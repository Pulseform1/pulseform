# prints everything anybody says in the story, in order. python3 script.py [scene ...]
import re,sys,os
s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'story.js')).read()
s=re.sub(r'\\u([0-9a-f]{4})',lambda m:chr(int(m.group(1),16)),s); S=s[s.index('const SCENES = {'):s.index('  const NEED = {') if '  const NEED = {' in s else None]
M=list(re.finditer(r"\n    (\w+): (?:C => |\(\) => |async s => )",S))
for i,m in enumerate(M):
    k=m.group(1)
    if sys.argv[1:] and k not in sys.argv[1:]: continue
    b=S[m.start():M[i+1].start() if i+1<len(M) else len(S)]; print('\n== '+k)
    for q in re.finditer(r"(?:say\((\w+|'\w+'), |(th)\(|\[(H|R|G|W|V), )['`]((?:[^'`\\]|\\.)*)['`]|(?:pick\(s, )(\[[^\]]*\])",b): print('  ',(q.group(1) or q.group(3) or 'V thinks')+':',q.group(4)) if q.group(4) else print('   >',q.group(5))
