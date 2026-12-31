# Sculpts the two Teslas (here) and the five cars in shapes.py from smooth curves, bakes their paint details, writes out/<name>.bin + .png
import numpy as np, sys, struct, json
from scipy.interpolate import PchipInterpolator, CubicSpline
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
import fast_simplification as fs, os
RES=float(os.environ.get('RES','1'))
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
def curve(d, kind=''):
    k=sorted(d.items()); x=np.array([a for a,_ in k],float); y=np.array([b for _,b in k],float)
    p=PchipInterpolator(x,y); xs=np.linspace(x[0],x[-1],800); ys=p(xs)
    if 1:
        n=int(800*.035*(.4 if kind in('nose','tail','sec') else 1)); pad=np.pad(ys,n*3,mode='reflect',reflect_type='odd'); ys=gaussian_filter(pad,n*.55)[n*3:-n*3]
    dy=np.gradient(ys,xs)
    f=lambda q: np.interp(q,xs,ys); f.d=lambda q: np.interp(q,xs,dy); return f
def smax(a,b,r):
    h=np.maximum(r-np.abs(a-b),0)/r; return np.maximum(a,b)+h*h*h*r/6
def smin(a,b,r): return -smax(-a,-b,r)
def step(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
g=lambda x,c,s: np.exp(-((x-c)/s)**2)
CARS={
'model3':dict(paint=(238,240,243),W=.925,AX=1.4375,wheel=.334,arch=.375,clad=0,bot=.15,mark=.012,
  top={2.35:.60,2.27:.665,2.18:.715,2.05:.76,1.85:.812,1.6:.862,1.3:.905,1.0:.933,.7:.95,0:.965,-1:1.0,-1.6:1.055,-1.95:1.087,-2.2:1.098,-2.36:1.108,-2.45:1.11},
  nose={0:2.12,.14:2.20,.21:2.285,.25:2.30,.30:2.265,.36:2.262,.40:2.297,.44:2.292,.50:2.272,.60:2.262,.665:2.235,.74:2.17,.88:2.02,1.2:1.9},
  tail={0:2.2,.15:2.25,.28:2.33,.40:2.395,.52:2.418,.62:2.415,.70:2.385,.8:2.36,.95:2.355,1.03:2.375,1.09:2.40,1.2:2.38},
  plan={2.4:.83,2.0:.888,1.44:.913,.8:.905,0:.908,-.8:.916,-1.44:.924,-1.9:.905,-2.4:.85},
  sec={0:-.2,.14:-.105,.2:-.05,.28:-.018,.36:-.004,.44:0,.54:-.012,.66:-.010,.76:-.006,.84:-.012,.92:-.03,1.0:-.062,1.1:-.12,1.3:-.3},
  roof={1.15:.83,.98:.925,.75:1.055,.5:1.175,.25:1.28,.05:1.35,-.15:1.405,-.35:1.435,-.6:1.443,-.85:1.432,-1.1:1.397,-1.35:1.335,-1.6:1.25,-1.85:1.153,-2.05:1.07,-2.3:.95},
  gw={.8:.90,.95:.85,1.1:.785,1.25:.71,1.35:.65,1.5:.55}, gz={1.1:.95,.7:.985,.2:1,-.8:1,-1.3:.975,-1.7:.90,-2.1:.78},
  crease={1.1:.36,.75:.375,-.23:.417,-1.0:.455}, k=[.40,.30,.17,.20,.075,.085,.055],
  ws={1.1:.76,.95:.74,.75:.655,.5:.58,.2:.53,-.1:.505,-.5:.50,-1:.505,-1.5:.53,-2.1:.57},rg=-1.965),
'modely':dict(paint=(20,72,178),W=.96,AX=1.445,wheel=.356,arch=.405,clad=1,bot=.185,mark=.012,
  top={2.45:.68,2.36:.755,2.25:.80,2.07:.858,1.85:.91,1.6:.96,1.3:1.01,1.0:1.045,.7:1.06,0:1.075,-1:1.11,-1.6:1.165,-1.95:1.195,-2.2:1.205,-2.36:1.215,-2.45:1.22},
  nose={0:2.17,.18:2.235,.25:2.33,.30:2.345,.36:2.30,.42:2.30,.47:2.345,.52:2.345,.6:2.32,.7:2.31,.76:2.28,.83:2.22,.95:2.1,1.3:1.9},
  tail={0:2.2,.18:2.30,.32:2.40,.46:2.44,.56:2.43,.62:2.40,.78:2.40,.88:2.385,1.0:2.36,1.08:2.37,1.17:2.41,1.3:2.38},
  plan={2.4:.865,2.0:.925,1.44:.95,.8:.94,0:.945,-.8:.952,-1.44:.96,-1.9:.94,-2.4:.88},
  sec={0:-.2,.17:-.105,.24:-.05,.33:-.016,.42:-.002,.5:0,.6:-.012,.75:-.010,.86:-.004,.94:-.010,1.03:-.03,1.12:-.066,1.22:-.125,1.45:-.3},
  roof={1.2:.93,1.03:1.03,.8:1.165,.55:1.30,.3:1.418,.1:1.498,-.1:1.56,-.3:1.6,-.55:1.622,-.8:1.624,-1.1:1.607,-1.4:1.558,-1.65:1.488,-1.9:1.392,-2.1:1.295,-2.28:1.195,-2.45:1.08},
  gw={.9:.935,1.05:.885,1.2:.825,1.35:.755,1.5:.68,1.65:.59}, gz={1.1:.95,.7:.985,.2:1,-.9:1,-1.4:.98,-1.8:.925,-2.3:.82},
  crease={1.1:.39,.75:.41,-.2:.45,-1.0:.49}, k=[.40,.30,.17,.20,.075,.085,.055],
  ws={1.2:.80,1.05:.775,.81:.70,.5:.615,.2:.565,-.1:.545,-.6:.54,-1.2:.545,-1.6:.55,-2.3:.57},rg=-2.14)}
from shapes import SHAPES,make_sdf
import details
name=sys.argv[1]; REAL=name in SHAPES; C=SHAPES[name] if REAL else CARS[name]; HERE=os.path.dirname(os.path.abspath(__file__))
if os.path.exists(f'{HERE}/fit-{name}.json') and not os.environ.get('NOFIT'):  # numbers measured from photos
    for k,v in json.load(open(f'{HERE}/fit-{name}.json')).items(): C[k]={float(a):b for a,b in v.items()} if isinstance(v,dict) else v
K={k:curve(v,k) if isinstance(v,dict) else v for k,v in C.items()}
W,AX=C['W'],C['AX']; Y=C.get('clad',0); WH=C['wheel']; dy=.115*Y
def bow(x,z):
    q=(np.abs(x)/W); return C['k'][0]*q**2.9*step(.9,2.1,z), C['k'][1]*q**3.0*step(-1.3,-2.2,z)
def sdf(p,detail=True):
    x=np.abs(p[...,0]); y=p[...,1]; z=p[...,2]
    bf,br=bow(x,z); zz=z+bf-br
    q=x/W
    # height of the bonnet, sides and boot; raised wings over the front wheels
    hood=step(.7,1.2,z)
    crown=C['k'][4]*q**3.2*(1-hood)+hood*(C['k'][5]*q**6-.028*g(x,.66,.17)*step(2.25,1.7,z)*1)
    t=K['top'](zz)-crown; d1=(y-t)/np.sqrt(1+K['top'].d(zz)**2)
    d2=(zz-K['nose'](y))/np.sqrt(1+K['nose'].d(y)**2); d3=(-zz-K['tail'](y))/np.sqrt(1+K['tail'].d(y)**2)
    hw=K['plan'](z)+K['sec'](y)
    for a in (AX,-AX):
        r=np.hypot(z-a,y-WH); hw=hw+.016*np.exp(-((r-C['arch']-.01)/.075)**2)*step(.1,.3,y)
    yc=K['crease'](z); fade=step(1.12,.95,z)*step(-1.16,-.95,z); hw=hw+fade*(.012*np.exp(-(np.maximum(y-yc,0)/.07)**2)*(y>yc)+(.012-.034*step(0,.055,yc-y))*(y<=yc))
    d4=x-hw
    lo=smax(smax(d1,d4,.075),smax(d2,d3,.02),.07)
    lo=smax(lo,C['bot']+.05*step(1.9,2.25,z)+.06*step(-1.9,-2.35,z)-y,.05)
    # glass house
    wb=C['k'][2]*(x/.75)**2.2*step(-.2,.7,z); wr=C['k'][3]*(x/.7)**2.4*step(-.9,-1.9,z); zg=z+wb-wr
    e1=(y-(K['roof'](zg)-C['k'][6]*(x/.6)**2.4))/np.sqrt(1+K['roof'].d(zg)**2)
    e4=(x-K['gw'](y)*K['gz'](z))*.92
    gh=smax(smax(smax(e1,e4,.085),(.94 if Y else .80)-y,.02),np.maximum(z-1.12,-2.2-z),.03)
    d=smin(lo,gh,.045)
    # crease where the boot lid ends, and the bumper's lower grille
    if detail:
        ax,ay,ah=((.43,.405,.05) if Y else (.47,.275,.032)); ap=smax(smax(np.abs(x)-ax,np.abs(y-ay)-ah,.03),1.9-z,.01); d=smax(d,-smax(ap,(K['nose'](y)-bf-.06)-z,.01),.008)
        pl=smax(np.abs(x)-(.17 if Y else .20),np.abs(y-(.50 if Y else .785))-.062,.03); d=np.where(z<-2,smax(d,-smax(pl,z+K['tail'](y)-.018-br,.01),.015),d)
    for a in (AX,-AX):
        r=np.hypot(z-a,y-WH); d=smax(d,-smax(r-C['arch'],.52-x,.01),.012)
    return d
def grad(p,e=1.5e-3):
    n=np.stack([sdf(p+np.eye(3)[i]*e)-sdf(p-np.eye(3)[i]*e) for i in range(3)],-1); return n/(np.linalg.norm(n,axis=-1,keepdims=True)+1e-12), np.linalg.norm(n,axis=-1)/(2*e)
def mesh():
    h=float(os.environ.get('H','.0125')); xs=np.arange(-h*2.5,1.02,h); ys=np.arange(.08,YR[1]+.05 if REAL else 1.7,h); zs=np.arange(ZR[0]-.06,ZR[1]+.06,h) if REAL else np.arange(-2.5,2.42,h)
    V=np.empty((len(xs),len(ys),len(zs)),np.float32)
    for i,xx in enumerate(xs):
        yy,zz=np.meshgrid(ys,zs,indexing='ij'); V[i]=sdf(np.stack([np.full_like(yy,xx),yy,zz],-1))
    v,f,_,_=marching_cubes(V,0); v=v*h+[xs[0],ys[0],zs[0]]
    f=f[(v[f][:,:,0].max(1)>-h*1.01)]
    for _ in range(4):
        n,l=grad(v); v=v-n*(sdf(v)/np.maximum(l,.3))[:,None]
    v,f=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=int(sys.argv[2]) if len(sys.argv)>2 else 15000,agg=3)
    v=v.astype(float)
    for _ in range(3):
        n,l=grad(v); s=np.clip(sdf(v)/np.maximum(l,.3),-.01,.01); v=v-n*s[:,None]
    v[np.abs(v[:,0])<.003,0]=0; V=list(map(tuple,v)); F2=[]; cutp={}
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in cutp: t=V[k[0]][0]/(V[k[0]][0]-V[k[1]][0]); cutp[k]=len(V); V.append((0.,)+tuple(V[k[0]][i]+(V[k[1]][i]-V[k[0]][i])*t for i in (1,2)))
        return cutp[k]
    for t in f.tolist():
        xs_=[V[i][0] for i in t]
        if min(xs_)>=0: F2.append(t); continue
        if max(xs_)<=0: continue
        q=[]
        for i in range(3):
            a,b=t[i],t[(i+1)%3]
            if V[a][0]>=0: q.append(a)
            if V[a][0]*V[b][0]<0: q.append(mid(a,b))
        for i in range(1,len(q)-1): F2.append([q[0],q[i],q[i+1]])
    if REAL: # corners near the rim of a wheel arch go exactly onto the rim, so it is a clean circle
        v=np.array(V)
        for a in (AX,-AX):
            r=np.hypot(v[:,2]-a,v[:,1]-WH); i=np.nonzero((np.abs(r-C['arch'])<.013)&(v[:,0]>.6)&(v[:,1]>.2))[0]; k=(C['arch']+.004)/r[i]; q=np.stack([np.full(len(i),1.1),WH+(v[i,1]-WH)*k,a+(v[i,2]-a)*k],1); o=np.stack([q[:,0],WH+(q[:,1]-WH)*1.05,a+(q[:,2]-a)*1.05],1)
            for _ in range(80): o[:,0]-=np.clip(sdf(o)*.8,-.01,.1)
            near=v[i,0]>o[:,0]-.022; v[i[near]]=np.stack([o[:,0]-.002,q[:,1],q[:,2]],1)[near]
        V=list(map(tuple,v))
    v=np.array(V); f=np.array(F2); used=np.unique(f); mp_=np.zeros(len(v),int); mp_[used]=np.arange(len(used)); v=v[used]; f=mp_[f]
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); a=np.linalg.norm(fn,axis=1); f=f[a>1e-9]
    n,_=grad(v+[1e-4,0,0]); n[v[:,0]==0,0]=0; n/=np.linalg.norm(n,axis=1,keepdims=True)
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    if (fn*n[f[:,0]]).sum(1).mean()<0: f=f[:,[0,2,1]]
    return v,f,n
# ---- 2D helpers for painting ----
def poly(px,py,P):
    P=np.array(P,float); d=np.full(px.shape,1e9); s=np.ones(px.shape,bool); s[:]=False
    for (ax,ay),(bx,by) in zip(P,np.roll(P,-1,0)):
        ex,ey=bx-ax,by-ay; wx,wy=px-ax,py-ay; t=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1); d=np.minimum(d,np.hypot(wx-ex*t,wy-ey*t))
        c=((ay>py)!=(by>py))&(px<(bx-ax)*(py-ay)/((by-ay) if by!=ay else 1e-9)+ax); s^=c
    return np.where(s,-d,d)
def line(px,py,P):
    P=np.array(P,float); d=np.full(px.shape,1e9)
    for (ax,ay),(bx,by) in zip(P[:-1],P[1:]):
        ex,ey=bx-ax,by-ay; t=np.clip(((px-ax)*ex+(py-ay)*ey)/(ex*ex+ey*ey+1e-12),0,1); d=np.minimum(d,np.hypot(px-ax-ex*t,py-ay-ey*t))
    return d
def smoothpts(P,closed=True,n=12):
    P=np.array(P,float); 
    if closed: P=np.vstack([P,P[:1]])
    t=np.r_[0,np.cumsum(np.sqrt(np.linalg.norm(np.diff(P,axis=0),axis=1)))]; c=CubicSpline(t,P,bc_type='periodic' if closed else 'natural'); return c(np.linspace(0,t[-1],n*len(P)))[: -1 if closed else None]
L3=dict( # spots measured from photos. (z, y) on the sides, (x, y) on the nose and tail, (x, z) on top
 dlo=[(.90,.922),(.57,.937),(.28,.948),(-.06,.962),(-.25,.978),(-.52,1.0),(-.8,1.02),(-1.06,1.038),(-1.3,1.068),(-1.46,1.105),(-1.555,1.15),(-1.585,1.18),(-1.545,1.19),(-1.39,1.215),(-1.19,1.28),(-1.02,1.33),(-.82,1.365),(-.54,1.382),(-.36,1.375),(-.12,1.348),(.03,1.317),(.17,1.27),(.32,1.20),(.48,1.115),(.61,1.04),(.75,.965),(.84,.93)],
 bp=[(-.335,1.42),(-.245,.93),(-.295,.93),(-.485,1.42)],qtr=[(-1.13,1.33),(-1.01,1.02)],
 vent=[(1.135,.753),(1.05,.762),(.935,.772),(.955,.757),(1.03,.742),(1.075,.708)],
 dF=[(.97,.915),(.965,.84),(.945,.75),(.935,.68),(.925,.53),(.89,.282)],dB=[(-.245,.985),(-.25,.90),(-.26,.82),(-.258,.70),(-.235,.56),(-.212,.50),(-.23,.42),(-.24,.297)],
 dR=[(-1.335,1.075),(-1.335,.98),(-1.285,.87),(-1.19,.73),(-1.06,.60),(-.95,.48),(-.87,.37),(-.80,.33),(-.72,.31)],dS=[(.89,.282),(-.24,.297),(-.72,.31)],
 hF=[(.05,.848),(-.05,.848),(-.095,.855),(-.16,.872),(-.165,.886),(-.125,.886),(-.09,.868),(.045,.861)],hR=[(-.95,.89),(-1.07,.90),(-1.16,.917),(-1.17,.932),(-1.125,.932),(-1.08,.914),(-.955,.904)],
 lamp=[(2.212,.612),(2.17,.645),(2.09,.700),(2.01,.727),(1.93,.740),(1.80,.752),(1.71,.754),(1.775,.722),(1.84,.688),(1.92,.665),(2.01,.650),(2.09,.638),(2.165,.622)],
 drl=[(2.165,.638),(2.10,.650),(2.045,.659),(2.03,.652),(1.96,.660),(1.90,.672),(1.84,.700),(1.75,.742)],
 hood=[(0,2.235),(.30,2.208),(.42,2.165),(.50,2.08),(.56,1.86),(.62,1.6),(.68,1.3),(.725,1.0)],
 fgap=[(1.71,.754),(1.62,.76),(1.555,.71)],bgap=[(-2.10,.84),(-2.10,.76),(-2.08,.67),(-2.05,.642),(-1.98,.628),(-1.76,.612)],
 trunk=[(.60,.85),(.585,.77),(.565,.72),(.52,.692),(.44,.682),(0,.682)],
 grille=[(-.36,.322),(.36,.322),(.45,.312),(.505,.285),(.585,.252),(.50,.236),(.30,.230),(-.30,.230)],
 dif=[(0,.465),(.28,.46),(.47,.44),(.54,.42),(.58,.35),(.61,.27),(.66,.215),(.80,.15)],ref=[(.25,.443),(.47,.42),(.53,.40)],
 tls=[(-1.845,.990),(-1.91,.93),(-1.97,.90),(-2.04,.86),(-2.10,.842),(-2.6,.842),(-2.6,.985),(-2.07,.978)],tlin=.36,cowl=.985)
LY=dict(
 dlo=[(.905,1.055),(.81,1.047),(.34,1.08),(-.28,1.118),(-.81,1.148),(-1.15,1.168),(-1.30,1.188),(-1.42,1.225),(-1.51,1.275),(-1.575,1.325),(-1.53,1.342),(-1.42,1.382),(-1.12,1.468),(-.81,1.52),(-.48,1.535),(-.10,1.524),(.12,1.495),(.34,1.42),(.58,1.302),(.76,1.18),(.88,1.075)],
 bp=[(-.415,1.6),(-.345,1.05),(-.185,1.05),(-.295,1.6)],qtr=[(-1.22,1.5),(-1.20,1.1)],
 vent=[(1.185,.853),(1.10,.858),(.962,.862),(1.0,.842),(1.06,.83),(1.115,.795)],
 dF=[(.945,1.05),(.97,.98),(.965,.85),(.96,.72),(.96,.46),(.915,.255)],dB=[(-.27,1.115),(-.25,.94),(-.215,.71),(-.195,.53),(-.20,.39),(-.21,.28)],
 dR=[(-1.355,1.20),(-1.345,1.09),(-1.29,1.0),(-1.28,.86),(-1.25,.79)],dS=[(.95,.262),(-.21,.29),(-.98,.31)],
 hF=[(.05,.932),(-.08,.938),(-.15,.962),(-.155,.976),(-.105,.976),(-.05,.954),(.05,.950)],hR=[(-.96,.992),(-1.09,1.002),(-1.17,1.026),(-1.175,1.040),(-1.12,1.038),(-1.06,1.016),(-.96,1.008)],
 lamp=[(2.215,.730),(2.15,.766),(2.05,.788),(1.94,.822),(1.85,.842),(1.95,.768),(2.07,.738),(2.15,.727)],
 drl=[(2.20,.735),(2.13,.744),(2.05,.756),(1.97,.783),(1.90,.815)],
 pod=[(1.955,.648),(2.09,.634),(2.215,.622),(2.165,.580),(2.08,.575),(1.985,.582)],
 hood=[(0,2.235),(.30,2.21),(.44,2.175),(.52,2.09),(.58,1.9),(.64,1.65),(.70,1.3),(.745,1.03)],
 fgap=[(1.85,.842),(1.76,.85),(1.68,.80)],bgap=[(-2.10,.96),(-2.10,.85),(-2.075,.75),(-2.0,.708),(-1.78,.682)],
 trunk=[(.575,.96),(.58,.81),(.56,.60)],curt=[(.905,.58),(.90,.48),(.84,.35),(.69,.332),(.2,.315),(0,.312)],
 grille=[(-.31,.452),(0,.470),(.31,.452),(.45,.415),(.53,.378),(.49,.348),(.2,.338),(-.31,.338)],
 dif=[(0,.605),(.43,.60),(.55,.585),(.62,.53),(.73,.40),(.80,.365),(.96,.35)],ref=[(.42,.56),(.55,.55)],
 tls=[(-1.87,1.118),(-1.95,1.055),(-2.02,1.01),(-2.09,.972),(-2.24,.970),(-2.6,.985),(-2.6,1.115),(-2.2,1.12)],tlin=-1,cowl=1.02)
def paint(p):
    x=np.abs(p[:,0]);y=p[:,1];z=p[:,2]; n,_=grad(p,2e-3); N=len(p); bf,br=bow(x,z); F=LY if Y else L3
    base=np.array(C['paint'],float); col=np.tile(base/255,(N,1)); al=np.ones(N)
    def put(m,c,a=1.): col[m]=np.array(c)/255.; al[m]=a
    def P(k,u,v,smooth=True): return poly(u,v,smoothpts(F[k],True,6) if smooth else F[k])
    def G(m,u,v,k,w=.0026,smooth=True):
        d=line(u,v,smoothpts(F[k],False,6) if smooth else F[k]); q=m&(d<w); put(q,(26,28,32)); q=m&(d>=w)&(d<w*2.6); col[q]*=.84
    ao=np.ones(N)
    for h in (.03,.08,.16): ao*=np.clip(.55+.45*sdf(p+n*h)/h,0,1)**.5
    ao=np.clip(ao,.45,1); ao=np.where((z<-1.85)&(y>.55),np.maximum(ao,.93),ao); side=(x>.55)&(n[:,0]>.25); top=n[:,1]>.35
    for k in ('dF','dB','dR'): G(side&(y<1.25),z,y,k)
    G(side,z,y,'dS',smooth=False); G((z>1.5)&(x>.7),z,y,'fgap'); G((z<-1.7)&(x>.6),z,y,'bgap')
    G(top&(y<1.12+dy)&(z>.9),x,z,'hood',.0028); G((z<-1.9)&(n[:,2]<-.25),x,y,'trunk')
    put(side&(P('hF',z,y)<0),(16,17,20)); put(side&(P('hR',z,y)<0),(16,17,20))
    v=P('vent',z,y,False); put(side&(v<.004),(52,55,61)); put(side&(v<0),(14,15,18))
    # side windows
    d=P('dlo',z,y); g0=(x>.45)&(n[:,0]>.1)&(y>.85+dy*.8); put(g0&(d<0),(15,16,19))
    bd=poly(z,y,F['bp']); gl=g0&(d<-.017)&(bd>0)&(line(z,y,F['qtr'])>.008)&(z<.70); put(gl,(10,13,18),0.)
    put(g0&(d<-.017)&(np.abs(bd)<.0022),(44,46,51)); put(g0&(np.abs(d+.0115)<.002),(30,32,36) if Y else (60,63,70))
    # windscreen, roof and back window: one dark sheet of glass
    wx=K['ws'](z); zf=F['cowl']-.17*(x/.72)**2.3; zr=C['rg']+.15*(x/.6)**2.6; dw=np.maximum(np.maximum(x-wx,z-zf),zr-z); g1=(y>.92+dy)&(n[:,1]>.12)&((d>.02)|(x<wx-.02))
    put(g1&(dw<0),(14,15,18)); clear=g1&(dw<-.028)&~((np.abs(z-.02)<.05)|(np.abs(z+.72)<.05)); put(clear,(8,11,16),0.); put(g1&(np.abs(z+.70)<.0025)&(dw<0),(50,52,58))
    put(top&(z<zf+.045)&(z>zf-.02)&(x<.76)&(z>.6)&((d>.02)|(x<.6)),(17,18,21))
    # front lights
    fr=(z>1.62)&(x>.40); h=P('lamp',z,y); put(fr&(h<.003),(24,26,30)); put(fr&(h<-.002),(30,33,39)); dl=line(z,y,smoothpts(F['drl'],False,6))
    if Y:
        for a0 in (2.0,2.045,1.955): put(fr&(h<-.012)&(np.hypot(z-a0,(y-.787-(2.0-a0)*.25)*1.3)<.014),(92,98,108))
        put(fr&(h<-.0005)&(dl<.0085),(255,255,255),.75)
        yb=.7415-.012*(x/.5)**2; bar=(z>1.95)&(x<.52); put(bar&(np.abs(y-yb)<.0135),(18,20,24)); put(bar&(np.abs(y-yb)<.0065),(255,255,255),.75)
        q=(z>1.9)&(x>.45); f=P('pod',z,y); put(q&(f<0),(15,16,19)); put(q&(f<-.010)&(np.abs(((z-1.95)/.055)%1-.5)<.06),(52,56,63)); G((z>1.9)&(y<.60),x,y,'curt',.0022)
    else:
        for a0 in (1.90,1.965,2.03):
            w=np.abs(z-a0+(y-.70)*.8); put(fr&(h<-.008)&(w<.022)&(y>.68),(96,103,114)); put(fr&(h<-.012)&(w<.011)&(y>.685),(190,204,220))
        put(fr&(h<0)&(dl<.0068),(255,255,255),.75)
    f=P('grille',x,y); nz=z>1.8; put(nz&(f<0),(13,14,17)); put(nz&(f<-.012)&(np.abs(((y-.2)/.022)%1-.5)<.10),(36,38,43))
    put((z>1.7)&(y<(.272 if Y else .197)),(18,19,22))
    # back lights
    tl=P('tls',z,y,False); tin=F['tlin']+.10*np.clip((.985-y)/.14,0,1); t=tl if Y else np.maximum(tl,(tin-x)); bk=(z<-1.8)&(y>.6)
    put(bk&(t<0),(17,17,20))
    if Y:
        rb=bk&(t<-.004)&(x<.69)&(n[:,2]<-.1); put(rb&(np.abs(y-1.069)<.0175),(70,8,12)); put(rb&(np.abs(y-1.069)<.0095),(235,20,28),.5)
        q=poly(z,y,[(-2.005,1.072),(-2.115,1.076),(-2.105,1.032),(-2.055,1.032)]); put(bk&(x>.70)&(q<0),(225,22,30),.5)
        put(bk&(t<-.004)&(x<.46)&(y<1.045)&(y>1.0),(26,27,31))
    else:
        put(bk&(t<-.006),(70,10,14)); put(bk&(t<-.010)&(t>-.028)&~((x<tin+.05)&(y>.88)&(y<.955)),(235,20,28),.5)
        q=poly(z,y,[(-1.87,.978),(-1.93,.93),(-1.99,.945),(-2.05,.972)]); put(bk&(x>.68)&(q<0)&(t<-.006),(205,208,214))
        put(bk&(np.abs(x-.605)<.0028)&(y>.84)&(y<1.0),(14,14,16))
    dfx=np.interp(x,[a for a,_ in F['dif']],[b for _,b in F['dif']]); df=(z<-1.86)&(y<dfx); put(df,(21,22,25)); put(df&(y>dfx-.006),(40,42,47))
    put(df&(line(x,y,F['ref'])<.0085),(205,18,26)); put(df&(np.abs((x/.16)%1-.5)<.02)&(y<.30+dy)&(x<.5),(42,44,49))
    if not Y: put((z<-2)&(np.maximum(np.abs(x)-.20,np.abs(y-.785)-.062)<.004)&(n[:,2]<-.2),base*.80)
    if Y:
        put(side&(y<.283-.027*z-.004)&(np.abs(z)<1.6),(24,25,28)); put((x>.6)&(y<.36)&(z<-1.7),(24,25,28)); put((x>.7)&(y<.285)&(z>1.7),(24,25,28))
        for a in (AX,-AX):
            r=np.hypot(z-a,y-WH); m=(x>.6)&(n[:,0]>.2)&(y<WH+.6); put(m&(r<.463),(27,28,31)); put(m&(np.abs(r-.463)<.0018),(10,10,12))
    else: put((x>.6)&(y<.185),(22,23,26))
    for a in (AX,-AX):
        r=np.hypot(z-a,y-WH); put((r<C['arch']+.003)&(x>.5)&((n[:,0]<.7)|(x<.66)),(10,10,12))
    put(n[:,1]<-.75,(14,14,16)); col*=np.where(al>.9,ao,1)[:,None]
    return np.clip(col,0,1),al
# ---- pages of the picture: side, top, front, back; each looks along one axis ----
SZ=int(2048*RES)
CH={'side':(0,0,2048,680),'top':(0,684,2048,440),'front':(0,1128,1000,916),'back':(1048,1128,1000,916)}
CH={k:tuple(int(a*RES) for a in v) for k,v in CH.items()}
YR=(.10,1.68); ZR=(-2.46,2.38); XR=(-.01,1.0)
GLASSY=.98
if REAL: # one of the five cars in shapes.py: its own shape and its own paint
    YR,ZR=C['YR'],C['ZR']; XR=(-.04,1.0); GLASSY=.5; # XR: room past the middle, so the far-away picture never shows a line there
    sdf=make_sdf(C,K,smax,smin,step,details.extras(name,C,K,globals()))[0]; paint=details.make_paint(name,C,K,globals(),sdf,grad)
def uvof(ch,p):
    x0,y0,w,h=CH[ch]; X,Yy,Z=p[...,0],p[...,1],p[...,2]
    a={'side':(Z-ZR[0])/(ZR[1]-ZR[0]),'top':(Z-ZR[0])/(ZR[1]-ZR[0])}.get(ch,(X-XR[0])/(XR[1]-XR[0]))
    b=(X-XR[0])/(XR[1]-XR[0]) if ch=='top' else (Yy-YR[0])/(YR[1]-YR[0])
    return np.stack([(x0+a*w)/SZ,(y0+b*h)/SZ],-1)
def strip(job):
    ch,ss,r0,r1=job; x0,y0,w,h=CH[ch]
    if 1:
        a,b=np.meshgrid((np.arange(w*ss)+.5)/(w*ss),(np.arange(r0*ss,r1*ss)+.5)/(h*ss)); full=h; h=r1-r0; P=np.zeros(a.shape+(3,))
        if ch in('side','top'): P[...,2]=ZR[0]+a*(ZR[1]-ZR[0])
        else: P[...,0]=XR[0]+a*(XR[1]-XR[0])
        if ch=='top': P[...,0]=XR[0]+b*(XR[1]-XR[0])
        else: P[...,1]=YR[0]+b*(YR[1]-YR[0])
        ax,s,st={'side':(0,-1,1.05),'top':(1,-1,1.75),'front':(2,-1,ZR[1]+.04),'back':(2,1,ZR[0]-.06)}[ch]
        P[...,ax]=st; P=P.reshape(-1,3); end={'side':-.05,'top':.1,'front':0,'back':0}[ch]; live=np.ones(len(P),bool)
        for _ in range(90):
            i=np.nonzero(live)[0]
            if not len(i): break
            d=sdf(P[i]); P[i,ax]+=s*np.clip(d*.8,-.01,.12); live[i]=(np.abs(d)>4e-4)&((P[i,ax]-end)*s<0)
        hit=np.abs(sdf(P))<.004
        c=np.zeros((len(P),4)); 
        for k in range(0,len(P),400000):
            q=np.arange(k,min(k+400000,len(P))); q=q[hit[q]]
            if len(q): cc,aa=paint(P[q]); c[q,:3]=cc; c[q,3]=aa
        return ch,r0,r1,c.reshape(h*ss,w*ss,4).astype(np.float32),hit.reshape(h*ss,w*ss)
def bake(ss=2):
    from scipy.ndimage import distance_transform_edt
    img=np.zeros((SZ,SZ,4),np.float32); jobs=[(ch,ss,k,min(k+60,v[3])) for ch,v in CH.items() for k in range(0,v[3],60)]
    got={ch:(np.zeros((v[3]*ss,v[2]*ss,4),np.float32),np.zeros((v[3]*ss,v[2]*ss),bool)) for ch,v in CH.items()}
    with ProcessPoolExecutor(int(os.environ.get('CPU','2'))) as ex:
        for ch,a,b,c,h in ex.map(strip,jobs): got[ch][0][a*ss:b*ss]=c; got[ch][1][a*ss:b*ss]=h
    for ch,(x0,y0,w,h) in CH.items():
        c4,hit=got[ch]; idx=distance_transform_edt(~hit,return_distances=False,return_indices=True); c4=c4[idx[0],idx[1]]
        pm=c4.reshape(h,ss,w,ss,4); rgb=pm[...,:3].mean((1,3)); A=pm[...,3].mean((1,3)); near=c4[ss//2::ss,ss//2::ss,3]
        img[y0:y0+h,x0:x0+w,:3]=rgb; img[y0:y0+h,x0:x0+w,3]=A if REAL else np.where((near>.4)&(near<.9),near,A)
    if REAL: # no empty gaps between the pages
        i=distance_transform_edt(img.sum(2)==0,return_distances=False,return_indices=True); img=img[i[0],i[1]]
    return img
if __name__=='__main__':
    v,f,n=mesh(); print(name,'verts',len(v),'tris',len(f),'size',v.min(0),v.max(0))
    # each triangle takes the page it faces most; corners shared by two pages are doubled
    fn=n[f].mean(1); sc=np.stack([fn[:,0],fn[:,1]*1.05,fn[:,2]*1.1,-fn[:,2]*1.1],1); zc=v[f][:,:,2].mean(1); sc[:,2]=np.where(zc>1.2,sc[:,2],-9); sc[:,3]=np.where(zc<-1.3,sc[:,3],-9)
    yc=v[f][:,:,1].mean(1); sc[:,1]=np.where((yc<.55)|((yc<.9)&(zc<-2.2)),-9,sc[:,1]) # dips in the bumpers can't be seen from above
    c=sc.argmax(1); names=['side','top','front','back']; tv=v[f]; well=np.zeros(len(f),bool) # wheel wells are plain black: one dark corner of the picture
    for a in (AX,-AX):
        dz,dy_=tv[:,:,2]-a,tv[:,:,1]-WH; r=np.hypot(dz,dy_); inward=(fn[:,2]*dz.mean(1)+fn[:,1]*dy_.mean(1))/np.maximum(r.mean(1),1e-6)
        well|=(r<C['arch']+.012).all(1)&(tv[:,:,0].min(1)>.4)&((inward<-.45)|(tv[:,:,0].max(1)<.62)|(r<C['arch']-.004).all(1))
    c[well]=4; mp={}; P=[];Nn=[];UV=[];F=[]
    for t,ch in zip(f,c):
        r=[]
        for i in t:
            k=(i,ch)
            if k not in mp: mp[k]=len(P); P.append(v[i]); Nn.append(n[i]); UV.append(uvof(names[ch],v[i]) if ch<4 else np.array([1-2/SZ,1-1.5/SZ]))
            r.append(mp[k])
        F.append(r)
    P,Nn,UV,F=map(np.array,(P,Nn,UV,F))
    if '--nobake' not in sys.argv:
        img=np.asarray(Image.open(f'out/{name}.png'),np.float32)/255 if os.environ.get('REUSE') else bake(int(os.environ.get('SS','2'))); img=img.copy(); img[-3:]=(.03,.03,.035,1); I_=Image.fromarray((img*255+.5).astype(np.uint8)); I_.save(f'out/{name}.png'); I_.save(f'out/{name}.webp',quality=90,method=6,exact=True,alpha_quality=100)
        A=img[...,3]; 
        # mark triangles that touch glass
        ij=np.clip((UV*SZ).astype(int),0,SZ-1); pts=[UV[F].mean(1)]+[UV[F[:,k]] for k in range(3)]+[(UV[F[:,k]]*.6+UV[F].mean(1)*.4) for k in range(3)]
        gl=np.zeros(len(F),bool)
        for q in pts: u=np.clip((q*SZ).astype(int),0,SZ-1); gl|=A[u[:,1],u[:,0]]<GLASSY
        F=np.vstack([F[~gl],F[gl]]); cut=int((~gl).sum())
    else: cut=len(F)
    assert len(P)<65536
    open(f'out/{name}.bin','wb').write(struct.pack('<4I',len(P),len(F)*3,cut*3,0)+(P*1e4).round().astype('<i2').tobytes()+(Nn*127).round().astype('i1').tobytes()+(b'\0'*((-len(P)*9)%2))+(UV*65535).round().astype('<u2').tobytes()+F.astype('<u2').tobytes())
    print('bytes',len(open(f'out/{name}.bin','rb').read()),'verts',len(P),'glass tris',len(F)-cut)
