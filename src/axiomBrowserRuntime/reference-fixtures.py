import importlib.util,pathlib,json,random
p=pathlib.Path(__file__).parent;s=importlib.util.spec_from_file_location('core',p/'axiom_core.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m);core=m.Core(p)
r=random.Random(40328)
qs=[{'kind':'teacher_plan','state':[r.random() for _ in range(6)]} for _ in range(12)]+[{'kind':'math_proposal','goal':v} for v in ['∀ a b cap : Nat, a + b ≤ cap → a ≤ cap ∧ b ≤ cap','∀ n : Nat, n ≤ n + 5','True ∧ True','α = α','(2 : Nat) + 2 = 4']]+[{'kind':'rust_proposal','question':v} for v in ['Validate matching nested parentheses, square brackets, and braces.','Reverse a string','Count frequency of words','Compute median','Topological order of a graph']]+[{'kind':'vision_reconstruct','pixels':[r.random() for _ in range(64)]} for _ in range(8)]
print(json.dumps([{'request':q,'reference':core.dispatch(q)} for q in qs],allow_nan=False,separators=(',',':')))
