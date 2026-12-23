# Baja archivos de Poly Haven. Uso: baja.py jpg id...   |  hdr <res> id...  |  gltf <res> id...  |  tex <res> id...
import json,sys,subprocess,os
from concurrent.futures import ThreadPoolExecutor
R=os.environ.get('TALLER','taller'); A=os.path.join(R,'api'); os.makedirs(A,exist_ok=True); UA='Mozilla/5.0 (compatible; asset-fetch/1.0)'
def api(i):
    f=f'{A}/f_{i}.json'
    if not os.path.exists(f) or os.path.getsize(f)<50: subprocess.run(['curl','-s','-m','60','-A',UA,'-o',f,f'https://api.polyhaven.com/files/{i}'])
    return json.load(open(f))
def cu(u,f):
    os.makedirs(os.path.dirname(f),exist_ok=True)
    if not os.path.exists(f): 
        r=subprocess.run(['curl','-s','-f','--retry','3','-m','500','-A',UA,'-o',f+'.p',u]); 
        if r.returncode: return print('FALLA',u)
        os.rename(f+'.p',f)
    return f
T=[]; m=sys.argv[1]
if m=='jpg': T=[(api(i)['tonemapped']['url'],f'{R}/hdri/{i}.jpg') for i in sys.argv[2:]]
if m=='hdr': T=[(api(i)['hdri'][sys.argv[2]]['hdr']['url'],f'{R}/hdri/{i}_{sys.argv[2]}.hdr') for i in sys.argv[3:]]
if m=='gltf':
    for i in sys.argv[3:]:
        g=api(i)['gltf'][sys.argv[2]]['gltf']; T.append((g['url'],f'{R}/mod/{i}/{i}.gltf')); T+=[(x['url'],f'{R}/mod/{i}/{p}') for p,x in g['include'].items()]
if m=='tex':
    for i in sys.argv[3:]:
        d=api(i)
        for q in ('Diffuse','nor_gl','Rough','Displacement','AO'):
            if q in d: x=d[q][sys.argv[2]]; e='jpg' if 'jpg' in x else 'png'; T.append((x[e]['url'],f'{R}/tex/{i}/{q}.{e}'))
with ThreadPoolExecutor(8) as x: r=list(x.map(lambda t:cu(*t),T))
for f in r:
    if f and m in('jpg','hdr'): print(os.path.getsize(f)//1024,'KB',os.path.basename(f))
print('listos',sum(bool(f) for f in r),'de',len(T))
