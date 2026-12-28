# fzr.py <folder/o/name> <engine cr|ff> [max]: own system against stock, and what changes by chance; per page
import json,sys,glob,os,collections
D,E=sys.argv[1:3]; M=int(sys.argv[3]) if len(sys.argv)>3 else 6
def L(f,p):
    d=json.load(open(f,encoding='utf-8')); d=d.get('light') if E=='cr' else d.get(p)
    if not d: return None
    d=d.get('value',d) if 'out' not in d else d
    if 'out' not in d: d={'out':[json.dumps(v) for v in d.values()],'kinds':list(d)}  # a probe with a name for each value
    return d
own=[o for o in ('windows','macos','linux') if glob.glob(f'{D}/flags-{o}.txt') or 1]
P=sorted({os.path.basename(f).split('.')[1] for f in glob.glob(f'{D}/*.*.json')}) if E=='cr' else sorted(k for k in json.load(open(glob.glob(f'{D}/ff-stock-1.json')[0],encoding='utf-8')) if k!='who')
def grp(name,p):
    fs=sorted(glob.glob(f'{D}/{name}[0-9].{p}.json')+glob.glob(f'{D}/{name}.{p}.json')) if E=='cr' else sorted(glob.glob(f'{D}/ff-{name}-[0-9].json'))
    r=[]
    for f in fs:
        try: x=L(f,p)
        except Exception: x=None
        if x: r.append(x)
        else: print('   no result',os.path.basename(f),p,os.path.getsize(f))
    return r
pairs=[('stock','own'),('gstock','gown')] if E=='cr' else [('stock',sys.argv[4] if len(sys.argv)>4 else 'windows')]
for p in P:
    for a,b in pairs:
        S,O=grp(a,p),grp(b,p)
        if not S or not O: 
            if a=='stock': print(p,a,b,'missing',len(S),len(O))
            continue
        n=min(len(S[0]['out']),len(O[0]['out'])); un=0; dis=[]
        for i in range(n):
            x={q['out'][i] for q in S}; y={q['out'][i] for q in O}; un+=len(x)>1 or len(y)>1
            if not x&y: dis.append(i)
        print(p,f'{a}({len(S)}) {b}({len(O)})',n,'cases,',un,'by chance, differ',len(dis),dis[:14])
        for i in dis[:M]: print('     ',i,S[0]['out'][i][:20],O[0]['out'][i][:20],str(S[0]['kinds'][i])[:150])
