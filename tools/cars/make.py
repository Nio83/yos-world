# Sculpts the two Teslas from smooth curves, bakes their paint details, writes out/<name>.bin + .png
# Needs numpy, scipy, scikit-image, fast-simplification, pillow. Run: python make.py model3; python make.py modely; python pack.py   (about 3 minutes; RES=.5 SS=1 H=.02 gives a quick draft)
import numpy as np, sys, struct, json
from scipy.interpolate import PchipInterpolator, CubicSpline
from scipy.ndimage import gaussian_filter
from skimage.measure import marching_cubes
import fast_simplification as fs, os
RES=float(os.environ.get('RES','1'))
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
def curve(d, smooth=True):
    k=sorted(d.items()); x=np.array([a for a,_ in k],float); y=np.array([b for _,b in k],float)
    p=PchipInterpolator(x,y); xs=np.linspace(x[0],x[-1],800); ys=p(xs)
    if smooth:
        n=int(800*.035); pad=np.pad(ys,n*3,mode='reflect',reflect_type='odd'); ys=gaussian_filter(pad,n*.55)[n*3:-n*3]
    dy=np.gradient(ys,xs)
    f=lambda q: np.interp(q,xs,ys); f.d=lambda q: np.interp(q,xs,dy); return f
def smax(a,b,r):
    h=np.maximum(r-np.abs(a-b),0)/r; return np.maximum(a,b)+h*h*h*r/6
def smin(a,b,r): return -smax(-a,-b,r)
def step(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
g=lambda x,c,s: np.exp(-((x-c)/s)**2)
CARS={
'model3':dict(paint=(238,240,243),W=.925,AX=1.4375,wheel=.334,arch=.372,clad=0,bot=.15,
  top={2.35:.59,2.27:.675,2.18:.73,2.05:.772,1.85:.82,1.6:.865,1.3:.905,1.0:.933,.7:.95,0:.965,-1:1.0,-1.6:1.055,-1.95:1.087,-2.2:1.098,-2.36:1.108,-2.45:1.11},
  nose={0:2.12,.15:2.19,.25:2.24,.38:2.27,.52:2.283,.64:2.272,.74:2.225,.88:2.1,1.2:1.9},
  tail={0:2.2,.15:2.27,.28:2.355,.42:2.408,.56:2.418,.70:2.408,.78:2.372,.9:2.345,1.0:2.345,1.08:2.372,1.2:2.38},
  plan={2.4:.83,2.0:.888,1.44:.913,.8:.912,0:.918,-.8:.922,-1.44:.924,-1.9:.905,-2.4:.85},
  sec={0:-.2,.14:-.105,.2:-.066,.28:-.042,.42:-.036,.56:-.02,.70:-.002,.76:0,.84:-.006,.92:-.026,1.0:-.06,1.1:-.12,1.3:-.3},
  roof={1.15:.83,.98:.925,.75:1.055,.5:1.175,.25:1.28,.05:1.35,-.15:1.405,-.35:1.435,-.6:1.443,-.85:1.432,-1.1:1.397,-1.35:1.335,-1.6:1.25,-1.85:1.153,-2.05:1.07,-2.3:.95},
  gw={.8:.90,.95:.85,1.1:.785,1.25:.71,1.35:.65,1.5:.55}, gz={1.1:.95,.7:.985,.2:1,-.8:1,-1.3:.975,-1.7:.90,-2.1:.78},
  belt={.85:.935,.4:.952,-.4:.972,-1.1:1.0,-1.7:1.035},
  dlo={.80:.94,.7:.995,.5:1.095,.25:1.2,0:1.277,-.3:1.322,-.6:1.328,-.9:1.298,-1.2:1.225,-1.42:1.135,-1.62:1.026,-1.7:1.0},
  ws={1.1:.80,.9:.775,.5:.68,.1:.61,-.4:.575,-1:.565,-1.5:.58,-2.1:.60}, cowl=.955, rg=-1.965, bpil=-.21, lampy=0, deckx=.60),
'modely':dict(paint=(20,72,178),W=.96,AX=1.445,wheel=.358,arch=.402,clad=1,bot=.185,
  top={2.4:.62,2.3:.735,2.2:.80,2.07:.845,1.85:.90,1.6:.95,1.3:1.0,1.0:1.038,.7:1.06,0:1.075,-1:1.11,-1.6:1.165,-1.95:1.195,-2.2:1.205,-2.33:1.215,-2.45:1.22},
  nose={0:2.17,.18:2.235,.3:2.285,.45:2.318,.58:2.328,.7:2.315,.8:2.26,.95:2.13,1.3:1.9},
  tail={0:2.2,.18:2.27,.32:2.36,.48:2.415,.62:2.423,.78:2.408,.87:2.365,1.0:2.33,1.1:2.32,1.19:2.345,1.3:2.35},
  plan={2.4:.865,2.0:.925,1.44:.95,.8:.945,0:.95,-.8:.956,-1.44:.96,-1.9:.94,-2.4:.88},
  sec={0:-.2,.17:-.105,.24:-.066,.34:-.045,.5:-.038,.64:-.02,.79:-.002,.86:0,.94:-.006,1.03:-.028,1.12:-.065,1.22:-.125,1.45:-.3},
  roof={1.2:.93,1.03:1.03,.8:1.165,.55:1.30,.3:1.418,.1:1.498,-.1:1.56,-.3:1.6,-.55:1.622,-.8:1.624,-1.1:1.607,-1.4:1.558,-1.65:1.488,-1.9:1.392,-2.1:1.295,-2.28:1.195,-2.45:1.08},
  gw={.9:.935,1.05:.885,1.2:.825,1.35:.755,1.5:.68,1.65:.59}, gz={1.1:.95,.7:.985,.2:1,-.9:1,-1.4:.98,-1.8:.925,-2.3:.82},
  belt={.9:1.045,.4:1.062,-.4:1.085,-1.1:1.115,-1.9:1.165},
  dlo={.86:1.05,.75:1.105,.55:1.215,.3:1.335,.05:1.425,-.25:1.485,-.6:1.497,-.95:1.483,-1.3:1.43,-1.55:1.355,-1.8:1.24,-1.93:1.155},
  ws={1.1:.83,.9:.80,.5:.70,.1:.635,-.4:.60,-1:.59,-1.5:.605,-2.3:.64}, cowl=1.0, rg=-2.2, bpil=-.23, lampy=.115, deckx=.62)}
name=sys.argv[1]; C=CARS[name]; K={k:curve(v) if isinstance(v,dict) else v for k,v in C.items()}
W,AX=C['W'],C['AX']; Y=C['clad']; WH=C['wheel']; dy=C['lampy']
def bow(x,z):
    q=(np.abs(x)/W); return .40*q**2.9*step(.9,2.1,z), .30*q**3.0*step(-1.3,-2.2,z)
def sdf(p,detail=True):
    x=np.abs(p[...,0]); y=p[...,1]; z=p[...,2]
    bf,br=bow(x,z); zz=z+bf-br
    q=x/W
    # height of the bonnet, sides and boot; raised wings over the front wheels
    hood=step(.7,1.2,z)
    crown=.075*q**3.2*(1-hood)+hood*(.085*q**6-.028*g(x,.66,.17)*step(2.25,1.7,z)*1)
    t=K['top'](zz)-crown; d1=(y-t)/np.sqrt(1+K['top'].d(zz)**2)
    d2=(zz-K['nose'](y))/np.sqrt(1+K['nose'].d(y)**2); d3=(-zz-K['tail'](y))/np.sqrt(1+K['tail'].d(y)**2)
    hw=K['plan'](z)+K['sec'](y)
    for a in (AX,-AX):
        r=np.hypot(z-a,y-WH); hw=hw+.016*np.exp(-((r-C['arch']-.01)/.075)**2)*step(.1,.3,y)
    hw=hw+.006*step(.0,-1.2,z)*g(y,.8+dy,.12)
    d4=x-hw
    lo=smax(smax(d1,d4,.075),smax(d2,d3,.02),.07)
    lo=smax(lo,C['bot']+.05*step(1.9,2.25,z)+.06*step(-1.9,-2.35,z)-y,.05)
    # glass house
    wb=.17*(x/.75)**2.2*step(-.2,.7,z); wr=.20*(x/.7)**2.4*step(-.9,-1.9,z); zg=z+wb-wr
    e1=(y-(K['roof'](zg)-.055*(x/.6)**2.4))/np.sqrt(1+K['roof'].d(zg)**2)
    e4=(x-K['gw'](y)*K['gz'](z))*.92
    gh=smax(smax(smax(e1,e4,.085),.72-y,.02),np.maximum(z-1.12,-2.2-z),.03)
    d=smin(lo,gh,.045)
    # crease where the boot lid ends, and the bumper's lower grille
    if detail:
        ap=smax(smax(np.abs(x)-(.555+.04*Y),np.abs(y-(.262+dy*.55))-.046,.02),1.9-z,.01); d=smax(d,-smax(ap,(K['nose'](y)-bf-.045)-z,.01),.008)
        # number plate dip in the boot lid
        pl=smax(np.abs(x)-.29,np.abs(y-(.745+dy))-.075,.03); d=np.where(z<-2,smax(d,-smax(pl,z+2.375+(.0 if not Y else .0),.01),.015),d)
    for a in (AX,-AX):
        r=np.hypot(z-a,y-WH); d=smax(d,-smax(r-C['arch'],.52-x,.01),.012)
    return d
def grad(p,e=1.5e-3):
    n=np.stack([sdf(p+np.eye(3)[i]*e)-sdf(p-np.eye(3)[i]*e) for i in range(3)],-1); return n/(np.linalg.norm(n,axis=-1,keepdims=True)+1e-12), np.linalg.norm(n,axis=-1)/(2*e)
def mesh():
    h=float(os.environ.get('H','.0125')); xs=np.arange(-h*2.5,1.02,h); ys=np.arange(.08,1.7,h); zs=np.arange(-2.5,2.42,h)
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
def paint(p):
    x=np.abs(p[:,0]);y=p[:,1];z=p[:,2]; n,_=grad(p,2e-3); N=len(p); bf,br=bow(x,z)
    col=np.tile(np.array(C['paint'],float)/255,(N,1)); al=np.ones(N)
    def put(m,c,a=1.): col[m]=np.array(c)/255.; al[m]=a
    def mul(k): col[:]*=k[:,None]
    side=(n[:,0]>.45)
    # soft shade where surfaces meet
    ao=np.ones(N)
    for h in (.03,.08,.16): ao*=np.clip(.55+.45*sdf(p+n*h)/h,0,1)**.5
    ao=np.clip(ao,.45,1); 
    gap=lambda d,w=.0028:(d<w)
    S=dy
    # door gaps
    gz=[]; X=0.02 if Y else 0
    by=K['belt'](z)
    dl=[[(.76+X,.94+S),(.80+X,.80+S),(.79+X,.55+S*.6),(.74+X,.30+S*.4)],[(-.205,1.0+S),(-.215,.80+S),(-.225,.3+S*.4)],[(-1.13-X*4,1.03+S),(-1.10-X*3,.86+S),(-1.02-X,.72+S),(-.95-X,.55+S),(-.90,.42+S*.5),(-.86,.30+S*.4)]]
    d=np.minimum.reduce([line(z,y,smoothpts(l,False)) for l in dl]); d=np.minimum(d,line(z,y,[(.74+X,.30+S*.4),(-.86,.30+S*.4)]))
    side2=(x>.6)&(n[:,0]>.3)
    put(side2&gap(d,.003),(28,30,34)); m=side2&(d<.008)&(d>=.003); col[m]*=.86
    # bumper gaps
    fb=[[(1.80,.60+S),(1.86,.68+S),(1.85,.77+S)]]; rb=[[(-1.78,.62+S),(-1.90,.72+S),(-2.06,.80+S)]]
    d=np.minimum(line(z,y,fb[0]),line(z,y,rb[0])); put(side2&gap(d,.0025),(40,42,46))
    # bonnet gap
    top=n[:,1]>.35
    zz=z+bf
    hood=line(x,zz,smoothpts([(0,2.205+.03*Y),(.35,2.203+.03*Y),(.52,2.17+.03*Y),(.66,2.0),(.735,1.7),(.77,1.3),(.785,.98)],False)); 
    put(top&(y<1.05+S)&(z>.9)&gap(hood,.0026),(35,37,41)); m=top&(z>.9)&(hood<.007)&(hood>=.0026); col[m]*=.88
    # boot gap
    deck=n[:,1]>.5
    dk=line(x,z,[(C['deckx'],C['rg']+.02),(C['deckx']+.06,-2.17),(C['deckx']+.075,-2.3)]); put((deck&(z<C['rg']))&gap(dk,.0026),(35,37,41))
    rear=(z<-2.0)
    # handles
    for a in ((-.02,-.17),(-.84-X*2,-1.0-X*2)):
        hd=np.maximum(np.abs(z-(a[0]+a[1])/2)-(a[0]-a[1])/2,np.abs(y-(.835+S+(.012 if a[0]<-.5 else 0)))-.0135)
        put(side2&(hd<.003),(30,32,36)); base=np.array(C['paint'],float); put(side2&(hd<-.0005),base*.92+10*(not Y)*0); 
        put(side2&(hd<-.0005)&(z<(a[0]+a[1])/2+.022)&(z>(a[0]+a[1])/2+.018),(60,62,66))
    # small side camera
    q=((z-1.02-X)/.055)**2+((y-(.80+S))/.013)**2; put(side2&(q<1),(18,19,22)); q=((z-1.0-X)/.012)**2+((y-(.80+S))/.009)**2; put(side2&(q<1),(70,80,100))
    # ---- glass ----
    up=K['dlo'](z); bl=K['belt'](z); zlo,zhi=min(C['dlo']),max(C['dlo'])
    dd=np.maximum(np.maximum(y-up,bl-y)*.85,np.maximum(zlo+.03-z,z-zhi+.0)); g0=(x>.45)&(y>bl-.05)&(y<up+.05)&(n[:,0]>.35)&(z<zhi+.05)&(z>zlo-.05)
    put(g0&(dd<.0135),(16,17,20)); 
    gl=g0&(dd<-.004)&(np.abs(z-C['bpil']-(y-1.1-S)*-.06)>.047)
    zc=-1.115-X*4.5; cp=np.abs(z-zc-(y-1.1-S)*.22); gl&=cp>.016
    put(gl,(10,13,18),0.)
    ed=g0&(dd<-.004)&(np.abs(np.abs(z-C['bpil']-(y-1.1-S)*-.06)-.047)<.002); put(ed,(45,47,52))
    wx=K['ws'](z); zg=z+.17*(x/.75)**2.2*step(-.2,.7,z)*0
    zf=C['cowl']-.20*(x/.72)**2.3; zr=C['rg']+.17*(x/.6)**2.6
    dw=np.maximum(np.maximum(x-wx,z-zf),zr-z); g1=(y>.9+S)&(n[:,1]>.15)&(y>K['belt'](np.clip(z,-1.6,.8))+(-.04))
    put(g1&(dw<.010),(14,15,18)); 
    clear=g1&(dw<-.025-.02*(z>.2)); bars=(np.abs(z-.06+.0*x)<.05)|(np.abs(z+.62)<.045)
    put(clear&~bars,(8,11,16),0.); 
    put(g1&(np.abs(z+.6)<.0025)&(dw<.01),(50,52,58))
    # wiper park line / cowl
    put(top&(z<C['cowl']+.055-.20*(x/.72)**2.3)&(z>C['cowl']-.02-.20*(x/.72)**2.3)&(x<.74),(17,18,21))
    # ---- lights in front ----
    xf,yf=x,y-S
    HL=smoothpts([(.470,.628),(.535,.690),(.64,.742),(.75,.782),(.84,.806),(.895,.795),(.905,.735),(.87,.675),(.78,.638),(.62,.612)])
    front=(z>1.66)
    h=poly(xf,yf,HL); hs=np.maximum(h,(1.66+.9*np.abs(y-S-.775)-z)*.8)
    # from the side the lamp runs back to a point on the wing
    sy=.735+.045*step(2.15,1.72,z)
    L=front&(hs<0)
    put(front&(hs<.0035),(26,28,32)); put(L&(hs<-.0),(38,41,48))
    k=np.clip(-hs/.05,0,1); 
    # inside: white hook light along the top and outer edge, round projectors
    hook=L&(hs<-.007)&(hs>-.019)&((yf>.655+.33*(xf-.55))|(xf>.865))
    pr=[(.640,.668,.030),(.735,.700,.034),(.825,.735,.031)]
    for (cx,cy,r) in pr:
        q=np.hypot(xf-cx,(yf-cy)); put(L&(q<r+.006),(120,128,140)); put(L&(q<r),(22,25,32)); put(L&(q<r*.72),(178,196,215)); put(L&(q<r*.45),(238,246,255))
    put(hook,(255,255,255),.75) # .75 = glowing front light
    # badge spot: a small plain oval
    q=(x/.034)**2+((y-(.66+S))/.030)**2; put((z>2)&(q<1),(70,74,80)); put((z>2)&(q<.8),(198,203,210))
    # nose crease, lower grille and fog lamps
    nz=(z>1.95)
    put(nz&(np.abs(y-(.565+S))<.0022)&(x<.47),(np.array(C['paint'])*.72))
    a1=np.maximum(np.abs(x)-(.572+.04*Y),np.abs(y-(.262+S*.55))-.061); put(nz&(a1<.0),(15,16,19)); 
    put(nz&(a1<0)&(np.abs(((y-(.262+S*.55))/.024)%1-.5)<.10),(42,44,49))
    FG=smoothpts([(.625,.335),(.70,.345),(.80,.375),(.855,.41),(.862,.385),(.83,.31),(.76,.275),(.665,.268),(.625,.285)]); f=poly(xf,y-S*.75,FG); put((z>1.7)&(f<0),(18,19,22)); q=np.hypot((xf-.735)*1.,(y-S*.75-.32)*1.35); put((z>1.7)&(q<.034),(110,116,126)); put((z>1.7)&(q<.027),(226,234,242))
    put((z>1.9)&(y<.195+S*.5),(20,21,24))
    # ---- back lights: a C shape that wraps round the corner ----
    TL=smoothpts([(.365,.985),(.50,1.005),(.66,1.012),(.80,1.0),(.89,.965),(.915,.90),(.90,.845),(.83,.815),(.70,.812),(.60,.822),(.575,.85),(.60,.885),(.56,.925),(.46,.950)])
    yt=y-S; bk=(z<-1.98); t=poly(x,yt,TL); zcut=-(z+2.05); t=np.maximum(t,(z+2.02)*.9)
    R=bk&(t<0); put(bk&(t<.004),(24,12,14)); put(R,(120,8,14)); 
    cring=R&(t<-.008)&(t>-.030)&~((x<.66)&(yt<.915)&(yt>.86)); put(cring,(235,22,30),.5) # .5 = glowing back light
    inner=R&(np.maximum(np.abs(x-.70)-.075,np.abs(yt-.862)-.012)<0); put(inner,(225,226,230))
    # gap between boot lid and wing across the lamp
    xs=C['deckx']+.075; put(bk&(np.abs(x-xs)<.0028)&(yt>.80),(24,18,20))
    put(rear&(n[:,2]<-.4)&(np.abs(yt-.808+.0*x)<.0026)&(x<xs),(30,31,35))
    # plate dip, reflectors and lower black part
    pl=np.maximum(np.abs(x)-.285,np.abs(yt-.745)-.07); put(rear&(pl<0)&(n[:,2]<-.2),np.array(C['paint'])*.72)
    put(rear&(np.maximum(np.abs(x)-.17,np.abs(yt-.808)-.008)<0),(20,21,24))
    q=np.maximum(np.abs(x-.735)-.075,np.abs(y-(.44+S))-.011); put(rear&(q<0),(170,16,22))
    dfy=.20+S*.6+(.165+S*.35)*step(-1.82,-2.22,z)+.03*step(.5,.8,x)*step(-2.1,-2.25,z); df=(z<-1.80)&(y<dfy); put(df,(23,24,27)); put(df&(np.abs((x/.14)%1-.5)<.03)&(y<dfy-.05)&(x<.5),(48,50,55))
    # sills and dark underside
    if Y:
        put((x>.6)&(y<.345-.02*step(-.8,.8,z)),(27,28,31))
        for a in (AX,-AX):
            r=np.hypot(z-a,y-WH); put((x>.6)&(r<C['arch']+.052)&(n[:,0]>.2)&(y<WH+.5),(27,28,31)); m=(x>.6)&(np.abs(r-C['arch']-.052)<.002)&(n[:,0]>.2); put(m,(12,12,14))
    else: put((x>.6)&(y<.215),(24,25,28))
    # wheel wells
    for a in (AX,-AX):
        r=np.hypot(z-a,y-WH); put((r<C['arch']+.004)&(x>.5)&((n[:,0]<.7)|(x<.62)),(12,12,14)); 
    put(n[:,1]<-.75,(14,14,16)); 
    col*=np.where(al>.9,ao,1)[:,None]
    return np.clip(col,0,1),al
# ---- pages of the picture: side, top, front, back; each looks along one axis ----
SZ=int(2048*RES)
CH={'side':(0,0,2048,680),'top':(0,684,2048,440),'front':(0,1128,1000,916),'back':(1048,1128,1000,916)}
CH={k:tuple(int(a*RES) for a in v) for k,v in CH.items()}
YR=(.10,1.68); ZR=(-2.46,2.38); XR=(-.01,1.0)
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
        ax,s,st={'side':(0,-1,1.05),'top':(1,-1,1.75),'front':(2,-1,2.42),'back':(2,1,-2.52)}[ch]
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
        img[y0:y0+h,x0:x0+w,:3]=rgb; img[y0:y0+h,x0:x0+w,3]=np.where((near>.4)&(near<.9),near,A)
    return img
if __name__=='__main__':
    os.makedirs('out',exist_ok=True)
    v,f,n=mesh(); print(name,'verts',len(v),'tris',len(f),'size',v.min(0),v.max(0))
    # each triangle takes the page it faces most; corners shared by two pages are doubled
    fn=n[f].mean(1); sc=np.stack([fn[:,0],fn[:,1]*1.05,fn[:,2]*1.1,-fn[:,2]*1.1],1); zc=v[f][:,:,2].mean(1); sc[:,2]=np.where(zc>1.2,sc[:,2],-9); sc[:,3]=np.where(zc<-1.3,sc[:,3],-9)
    yc=v[f][:,:,1].mean(1); sc[:,1]=np.where((yc<.55)|((yc<.9)&(zc<-2.2)),-9,sc[:,1]) # dips in the bumpers can't be seen from above
    c=sc.argmax(1); names=['side','top','front','back']; mp={}; P=[];Nn=[];UV=[];F=[]
    for t,ch in zip(f,c):
        r=[]
        for i in t:
            k=(i,ch)
            if k not in mp: mp[k]=len(P); P.append(v[i]); Nn.append(n[i]); UV.append(uvof(names[ch],v[i]))
            r.append(mp[k])
        F.append(r)
    P,Nn,UV,F=map(np.array,(P,Nn,UV,F))
    if '--nobake' not in sys.argv:
        img=bake(int(os.environ.get('SS','2'))); I_=Image.fromarray((img*255+.5).astype(np.uint8)); I_.save(f'out/{name}.png'); I_.save(f'out/{name}.webp',quality=90,method=6,exact=True,alpha_quality=100)
        A=img[...,3]; 
        # mark triangles that touch glass
        ij=np.clip((UV*SZ).astype(int),0,SZ-1); pts=[UV[F].mean(1)]+[UV[F[:,k]] for k in range(3)]+[(UV[F[:,k]]*.6+UV[F].mean(1)*.4) for k in range(3)]
        gl=np.zeros(len(F),bool)
        for q in pts: u=np.clip((q*SZ).astype(int),0,SZ-1); gl|=A[u[:,1],u[:,0]]<.98
        F=np.vstack([F[~gl],F[gl]]); cut=int((~gl).sum())
    else: cut=len(F)
    assert len(P)<65536
    open(f'out/{name}.bin','wb').write(struct.pack('<4I',len(P),len(F)*3,cut*3,0)+(P*1e4).round().astype('<i2').tobytes()+(Nn*127).round().astype('i1').tobytes()+(b'\0'*((-len(P)*9)%2))+(UV*65535).round().astype('<u2').tobytes()+F.astype('<u2').tobytes())
    print('bytes',len(open(f'out/{name}.bin','rb').read()),'verts',len(P),'glass tris',len(F)-cut)
