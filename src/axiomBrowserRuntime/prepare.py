"""Derive browser numeric tensors from exact canonical Axiom GitHub NPZ (no pickle)."""
import base64, hashlib, io, pathlib,json,sys,numpy as np
root=pathlib.Path(sys.argv[1]); data=base64.b64decode(b''.join((root/'neo-visual-adapter.npz.b64').read_bytes().split()),validate=True)
assert hashlib.sha256(data).hexdigest()=='65811958fd2090b12f20293e90c6c1fd62114439e7e56b2b13874be790910d1c'
a=np.load(io.BytesIO(data),allow_pickle=False)
visual={k: a[k].tolist() for i in range(4) for k in (f'w{i}',f'b{i}')}; pathlib.Path(__file__).with_name('visual.json').write_text(json.dumps(visual,separators=(',',':'),allow_nan=False))
print({k:a[k].shape for k in visual})
