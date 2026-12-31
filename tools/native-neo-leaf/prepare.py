"""Build a disposable native leaf from the repository's existing pinned Axiom inputs.
No model downloads, credentials, private input data or source configuration."""
from pathlib import Path
import hashlib
import json
import re
import shutil
import sys
ROOT = Path(__file__).resolve().parent
ASSETS = ROOT.parent.parent / 'src' / 'axiomBrowserRuntime'
PINS = {
    'teacher-checkpoint.json': '4d78593fa9b1851af418bf2c50d5bcfc4bfe8841e3396d09b805a3f3ae494565',
    'dense.rs': 'c1a2ab52844b738fc75bbd5625dcee483083b948a6af2a083ed813a6c0365242',
    'parity-fixtures.json': '4b85448753ef72e48b7f19b5db4ef8b780aa5a3a3dc464f0b1821de06a0f44fb',
}
def sha(data):
    return hashlib.sha256(data).hexdigest()
def exact(name):
    data = (ASSETS / name).read_bytes()
    if sha(data) != PINS[name]:
        raise ValueError('Canonical asset changed: ' + name)
    return data
def flat(v):
    return sum(v, []) if isinstance(v[0], list) else v
if len(sys.argv) != 2:
    raise SystemExit('Usage: prepare.py ABSOLUTE_EMPTY_OUTPUT_DIR')
out = Path(sys.argv[1])
if not out.is_absolute() or out.exists() and (not out.is_dir() or out.is_symlink() or any(out.iterdir())):
    raise ValueError('Separate empty output directory required')
if not out.exists():
    out.mkdir(mode=0o700)
if out.stat().st_mode & 0o077:
    raise ValueError('Private output directory required')
(out/'src').mkdir(mode=0o700)
for f in ('Cargo.toml','Cargo.lock','src/main.rs','src/source_verify.rs'):
    shutil.copyfile(ROOT/f,out/f)
(out/'src/canonical_dense.rs').write_bytes(exact('dense.rs'))
teacher = json.loads(exact('teacher-checkpoint.json'))['teacher']
(out/'src/weights.txt').write_text(' '.join(str(x) for k in ('e','eb','p','pb','d','db') for x in flat(teacher[k])),encoding='utf8')
shader = re.search(r'const shader=`([^`]+)`',(ASSETS/'runtime.ts').read_text(encoding='utf8'))[1]
if sha(shader.encode()) != '7c0dcb0a447da48d5d3eec0abb7aba537a6d39291db455692d74589e721f8b23':
    raise ValueError('Canonical WGSL changed')
(out/'src/dense.wgsl').write_text(shader,encoding='utf8')
fixtures = [q for q in json.loads(exact('parity-fixtures.json')) if q['request']['kind']=='teacher_plan']
if len(fixtures)!=12:
    raise ValueError('Expected 12 canonical teacher fixtures')
(out/'src/fixtures.txt').write_text('\n'.join(' '.join(map(str,q['request']['state']+flat(q['reference']['predicted_states'])+q['reference']['scores']+[q['reference']['action']])) for q in fixtures),encoding='utf8')
