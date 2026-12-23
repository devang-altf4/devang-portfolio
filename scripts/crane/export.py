# Turn solver frames into runtime data: sheet frame 0 faces +Z upright, crane flies toward +Z with +Y up.
import json, math, base64, struct
d = json.load(open('frames.json')); uv = d['uv']; fr = [[f[i:i+3] for i in range(0, len(f), 3)] for f in d['frames']]
near = lambda x, y: min(range(len(uv)), key=lambda i: (uv[i][0]-x)**2 + (uv[i][1]-y)**2)
C = {k: near(*p) for k, p in dict(tl=(-1,1), tr=(1,1), bl=(-1,-1), br=(1,-1), mid=(0,0)).items()}
L = fr[-1]; sub=lambda a,b:[a[k]-b[k] for k in range(3)]; dot=lambda a,b:sum(x*y for x,y in zip(a,b)); nrm=lambda a:[x/math.sqrt(dot(a,a)) for x in a]; crs=lambda a,b:[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
print({k: [round(v,2) for v in L[i]] for k,i in C.items()})
head, tail, w1, w2 = C['tl'], C['br'], C['tr'], C['bl']
X = nrm(sub(L[w1], L[w2])); f = sub(L[head], L[tail]); f = nrm([f[k]-dot(f,X)*X[k] for k in range(3)]); Y = crs(f, X)
low = sub(L[C['mid']], [(L[w1][k]+L[w2][k]+L[head][k]+L[tail][k])/4 for k in range(3)])
# neck and tail rise above the back in a crane, so "up" is where the tips are relative to the lowest body vertex
body=[p for i,p in enumerate(L) if i not in (head,tail,w1,w2)]
tips=[(L[head][k]+L[tail][k])/2 for k in range(3)]; cen=[sum(p[k] for p in body)/len(body) for k in range(3)]
if dot(sub(tips,cen),Y) < 0: Y=[-v for v in Y]; X=[-v for v in X]
Z = crs(X, Y); print('fwd check', round(dot(Z,f),3))
R=[X,Y,Z]; ap=lambda p:[dot(p,X),dot(p,Y),dot(p,Z)]
last=[ap(p) for p in L]; print('bbox', [ (round(min(p[k] for p in last),2), round(max(p[k] for p in last),2)) for k in range(3)])
for n,i in C.items(): print(n, [round(v,2) for v in last[i]])
# rotation matrix -> quaternion (rows are the new axes in old space)
m=R; t=m[0][0]+m[1][1]+m[2][2]
if t>0: s=math.sqrt(t+1)*2; q=[(m[2][1]-m[1][2])/s,(m[0][2]-m[2][0])/s,(m[1][0]-m[0][1])/s,s/4]
else:
    i=max(range(3),key=lambda k:m[k][k]); j,k=(i+1)%3,(i+2)%3; s=math.sqrt(1+m[i][i]-m[j][j]-m[k][k])*2; q=[0,0,0,0]; q[i]=s/4; q[j]=(m[j][i]+m[i][j])/s; q[k]=(m[k][i]+m[i][k])/s; q[3]=(m[k][j]-m[j][k])/s
keep=[0,2,4,6,9,12,15,18,20,22,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,40,41]
vals=[v for f in keep for p in fr[f] for v in p]; mx=max(abs(v) for v in vals)*1.0001
b=base64.b64encode(struct.pack('<%dh'%len(vals), *[round(v/mx*32767) for v in vals])).decode()
out=dict(verts=len(uv), frames=len(keep), at=[round(k/41,4) for k in keep], scale=round(mx,5), pose=[round(v,5) for v in q], uv=[round((v+1)/2,4) for p in uv for v in p], tri=[i for t in d['tri'] for i in t], pos=b)
json.dump(out, open('crane.json','w'), separators=(',',':')); import os; print('size', os.path.getsize('crane.json'), 'pose', out['pose'])
