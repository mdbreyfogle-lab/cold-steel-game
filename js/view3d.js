// Cold Steel: the 3D view (WebGL2). It draws the same battle as battle.js and changes no rule of it.
// The models are the ones the sprites are made from: G.rec hands their faces over, and the shader repeats the ramps,
// dithering and patterns of gfx.js. Shots, blasts, smoke and fire are balls and rods of light (effects, XF) that test the depth of the scene; marks are drawn on the 2D canvas above, through Battle.scr.
const V3 = (() => {
  const FAR = 1.25, FLOATS = 12, SHM = 2048, TL = 128;
  const TEX = { p: 1, r: 2, g: 3, h: 4, b: 5, w: 6, o: 7, t: 8 }, L = [-.5, .18, .85];
  let cv, gl = null, dead = false, prog, grd, post, shp, dyn, quad, pal, palN = 0, sky, tilt = null, own = [0, 0], fogT, fogC, gT, gB = null, tile, dirty, fbo, colT, depT, sfb, shT, fw = 0, fh = 0, meshes = {}, rows = new Map(), fxp, fxv, fx = new Float32Array(1 << 14), fn = 0, hT, hB = null, LB = null, gridN = 0, grid = null;
  // ----- geometry -----
  const row = m => { let r = rows.get(m); if (r === undefined) { r = palN++ % 512; rows.set(m, r); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pal); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, r, 7, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(m.buffer, m.byteOffset, 28)); } return r; };
  let buf = new Float32Array(1 << 18), n = 0, ox = 0, oy = 0, oz = 0, add = 0; // oz null: every corner follows the ground
  function sink(vs, C, mat, tex, dmg, seed) {
    if (tilt) { vs = vs.map(tilt); C = tilt(C); }
    const a = vs[0], b = vs[1], c = vs[2]; let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]; const wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz); if (l < 1e-6) return; if (nx * (a[0] - C[0]) + ny * (a[1] - C[1]) + nz * (a[2] - C[2]) < 0) l = -l; nx /= l; ny /= l; nz /= l;
    l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux, r = row(mat), t = (TEX[tex] || 0) + (GLOW.has(mat) ? 32 : 0) + add;
    if (n + vs.length * 3 * FLOATS > buf.length) { const o = buf; buf = new Float32Array(o.length * 2); buf.set(o); }
    const put = p => { const x = p[0] - a[0], y = p[1] - a[1], z = p[2] - a[2]; buf[n++] = p[0] + ox; buf[n++] = p[1] + oy; buf[n++] = p[2] + (oz ?? LB.land(p[0] + ox, p[1] + oy)); buf[n++] = nx; buf[n++] = ny; buf[n++] = nz; buf[n++] = x * ux + y * uy + z * uz; buf[n++] = x * vx + y * vy + z * vz; buf[n++] = r; buf[n++] = t; buf[n++] = dmg; buf[n++] = seed % 97; };
    for (let i = 1; i < vs.length - 1; i++) { put(a); put(vs[i]); put(vs[i + 1]); }
  }
  const GLOW = new Set(Object.keys(MAT).filter(k => /^g[RBGAWV]/.test(k)).map(k => MAT[k]));
  function model(x, y, f, fn, z = 0) { ox = x; oy = y; oz = z; add = f; G.rec(sink); G.at(0, 0, 0, 0); G.dmg(0); try { fn(); } finally { G.rec(null); G.dmg(0); } }
  function mesh(key, fn) { let m = meshes[key]; if (!m) { n = 0; model(0, 0, 0, fn); m = meshes[key] = vao(gl.createBuffer()); gl.bindBuffer(gl.ARRAY_BUFFER, m.b); gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, n), gl.STATIC_DRAW); m.n = n / FLOATS; } return m; }
  function vao(b) { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); let o = 0; [3, 3, 2, 4].forEach((k, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, FLOATS * 4, o * 4); o += k; }); gl.bindVertexArray(null); return { v, b, n: 0 }; }
  // ----- shaders -----
  // uV: middle of the view and its size; uR: cosine and sine of the turn, then of the tilt; uW: focal length, distance from that middle, nearest and farthest distance; uZ: height of the middle (Battle.lens). cam() gives right, up and distance.
  const CAM_ = `uniform vec4 uV,uR,uW;uniform float uZ;vec3 cam(vec3 p){p.z-=uZ;vec2 d=p.xy-uV.xy;float x=d.x*uR.x+d.y*uR.y,y=d.y*uR.x-d.x*uR.y;return vec3(x,p.z*uR.z-y*uR.w,uW.y-y*uR.z-p.z*uR.w);}`;
  const CELL = 8; let GW, GH, FW, FH, TW = 0; // heights and fog, by the size of the field (sized)
  const SIZE = 'uniform highp vec2 uSz;', HZ = `(uSz/${CELL}.+1.)`;
  const VIEW = `uniform vec3 uO;${CAM_}vec4 proj(vec3 p){vec3 c=cam(p);float D=uW.x,n=uW.z,f=uW.w;return vec4(c.x*2.*D/uV.z,c.y*2.*D/uV.w,(c.z*(f+n)-2.*f*n)/(f-n),c.z);}`;
  const LAND = `${SIZE}uniform highp sampler2D uT;float land(vec2 p){return texture(uT,(p/${CELL}.+.5)/${HZ}).r;}`;
  // Rich picture (S.opt.rich, V3.rich): the same shaders compiled once more with RICH set, so the normal picture never changes. uN: time, wet, clouds, mountains; uJ: color of the sun; uA: color of the sky; uM: where water lies.
  const NOISE = `float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
  const SHADE = `${LAND}uniform vec4 uK;vec3 haze(vec3 c){return mix(uK.rgb,c,exp(-uK.w/gl_FragCoord.w));}uniform vec4 uL[6];uniform vec3 uC[6];vec3 lit(vec3 p,vec3 n){vec3 c=vec3(0);for(int i=0;i<6;i++){if(uL[i].w<=0.)break;vec3 d=uL[i].xyz-p;float l=length(d),a=max(0.,1.-l/uL[i].w);c+=uC[i]*a*a*(.35+.65*max(0.,dot(n,d/max(l,1.))));}return floor(c*5.+.5)/5.;}
uniform sampler2D uF;uniform highp sampler2D uS;uniform vec4 uB;
#ifdef RICH
uniform highp vec4 uV,uR,uW,uN;uniform highp float uZ;uniform vec3 uJ,uA;uniform sampler2D uM;uniform float uD;uniform vec4 uE[4];uniform vec2 uEr[4];
${NOISE}
vec2 pool(vec2 p){return texture(uM,(p/${CELL}.+.5)/${HZ}).rg;}vec3 ember(vec2 p){float g=0.;for(int i=0;i<8;i++){float t=float(i)*2.4;g+=pool(p+vec2(cos(t),sin(t))*(8.+float(i)*7.)).g;}return vec3(1.,.42,.12)*(g/8.*1.25);}
vec3 night(vec3 c,vec3 p,vec3 n){if(uD<=0.)return c;float b=0.;for(int i=0;i<4;i++){if(uEr[i].x<=0.)break;vec2 d=p.xy-uE[i].xy;float l=length(d),a=dot(d/max(l,1.),uE[i].zw);b+=smoothstep(.86,.95,a)*pow(max(0.,1.-l/uEr[i].x),.8)*smoothstep(4.,26.,l)*(.45+.55*clamp(dot(n,normalize(vec3(-d,uEr[i].y-p.z)))+.35,0.,1.));}b=floor(b*8.+.5)/8.;return c*(mix(vec3(1),vec3(.2,.27,.44),uD*uD)+vec3(1.7,1.45,1.)*b*min(1.,uD*1.7));}
vec3 eye(){return vec3(uV.xy+vec2(-uR.y,uR.x)*uR.z*uW.y,uZ+uR.w*uW.y);}
float soft(vec3 p){vec2 g=(p.xy-vec2(${(L[0] / L[2]).toFixed(5)},${(L[1] / L[2]).toFixed(5)})*p.z-uB.xy)/uB.zw;if(abs(g.x)>1.||abs(g.y)>1.)return 1.;g=g*.5+.5;vec2 e=vec2(.8)/uB.zw;float r=0.;for(int i=0;i<9;i++){float z=(1.-texture(uS,g+e*vec2(i%3-1,i/3-1)).r)*320.-30.;r+=z>p.z+2.2?0.:1.;}return r/9.;}
float cloud(vec2 p){p=p*.0034+uN.x*vec2(.017,.008);return 1.-uN.z*smoothstep(.46,.7,vn(p)*.64+vn(p*2.7+9.)*.36);}
vec3 air(vec3 c,vec3 p,vec3 v){float d=1./gl_FragCoord.w,k=uW.y<1.?.0011:.0009;d=max(0.,d-(uW.y<1.?60.:uW.y*1.05));vec3 h=mix(uK.rgb,uJ*.62,.35*pow(max(0.,dot(-v,normalize(vec3(${L[0]},${L[1]},.25)))),4.));return mix(h,c,exp(-k*d-.0009*d*max(0.,1.-p.z/60.)));}
#endif
float fog(vec2 p){return 1.-texture(uF,p/uSz).a;}
float sun(vec3 p){vec2 g=(p.xy-vec2(${(L[0] / L[2]).toFixed(5)},${(L[1] / L[2]).toFixed(5)})*p.z-uB.xy)/uB.zw;if(abs(g.x)>1.||abs(g.y)>1.)return 1.;float z=(1.-texture(uS,g*.5+.5).r)*320.-30.;return z>p.z+2.2?0.:1.;}`;
  const VS = `#version 300 es
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in vec4 aM;${VIEW}
out vec3 vP;flat out vec3 vN;out vec2 vU;flat out vec4 vM;void main(){vP=aP+uO;vN=aN;vU=aU;vM=aM;gl_Position=proj(vP);}`;
  const FS = `#version 300 es
precision highp float;precision highp int;in vec3 vP;flat in vec3 vN;in vec2 vU;flat in vec4 vM;out vec4 o;uniform sampler2D uP;uniform float uH,uPx;${SHADE}
float hs(float a,float b,float c){uvec3 q=uvec3(ivec3(int(a),int(b),int(c)));uint h=q.x*374761393u+q.y*668265263u+q.z*1274126177u;h=(h^(h>>13))*1274126177u;return float(h^(h>>16))/4294967296.;}
void main(){ivec2 fc=ivec2(gl_FragCoord.xy/uPx);if(uH>.5&&((fc.x+fc.y)&1)==1)discard;
float A=abs(vU.x),B=abs(vU.y),m=vM.x;int t=int(vM.y+.5);bool fl=t>=64;t&=63;bool gw=t>=32;t&=31;
float s=1.6+dot(vN,vec3(${L}))*3.7+(((fc.x+fc.y)&1)==1?.22:-.22)-(vP.z-land(vP.xy)<5.?.5:0.);
#ifdef RICH
vec3 V=normalize(eye()-vP),LL=normalize(vec3(${L}));float sh=min(soft(vP+vN*1.2),cloud(vP.xy)),up=vP.z-land(vP.xy);
if(!gw){s-=1.7*(1.-sh);s-=.9*(1.-smoothstep(0.,16.,up));s+=(hs(floor(A*.5),floor(B*.5),vM.w+3.)-.5)*.55;s+=(1.4+uN.y)*sh*pow(max(0.,dot(vN,normalize(LL+V))),14.);}
#else
if(!gw&&sun(vP+vN*1.2)<.5)s-=1.7;
#endif
if(t==1){if(mod(A,8.)<1.||mod(B,8.)<1.)s-=1.1;}else if(t==2){if(mod(A,5.)<1.1)s+=.6;}else if(t==3){if(mod(B,3.)<1.3)s-=2.;}else if(t==4)m=mod(A+B,7.)<3.5?0.:2.;
else if(t==5){if(mod(B,4.)<1.||mod(A+mod(floor(B/4.),2.)*4.,8.)<1.)s-=.9;}
else if(t==6){float ca=floor(A/8.),cc=floor(B/13.),pa=mod(A,8.),pb=mod(B,13.);if(mod(B,26.)<1.2)s+=.9;if(pa>2.&&pa<6.2&&pb>3.&&pb<((pa>3.&&pa<5.2)?11.:10.)){float h=hs(ca,cc,vM.w+floor(vN.x*9.)+20.);if(h>.8&&vM.z<.3){m=1.;s=2.4+h*3.;gw=true;}else{m=0.;s=h*1.6+(pa<3.?1.:0.);}}}
else if(t==7){float pa=mod(A,5.),pb=mod(B,5.);if(pa>1.&&pa<4.&&pb>1.&&pb<4.){m=0.;s=.4;}}else if(t==8){if(mod(A,4.)<2.)s-=1.6;}
if(vM.z>0.){float h=hs(A/3.,B/3.,vM.w+7.);if(h<vM.z*.55){s-=2.6;if(h<vM.z*.05){m=1.;s=3.;gw=true;}}}
vec3 c=texelFetch(uP,ivec2(int(clamp(s+.5,0.,6.)),int(m+.5)),0).rgb;if(fl)c=min(vec3(1),c*1.5+.12);
#ifdef RICH
vec3 al=c;
#else
if(!gw)c+=lit(vP,vN)*(c+.12);
#endif
float v=fog(vP.xy);
#ifdef RICH
if(!gw){c*=mix(vec3(.86,.94,1.12),uJ*1.14,sh);c+=(uA+uK.rgb*.5)*pow(1.-max(0.,dot(vN,V)),3.)*.5*(.4+.6*max(0.,vN.z+.4));c=night(c,vP,vN)+lit(vP,vN)*(al+.12)+ember(vP.xy)*(al+.1)*max(0.,1.-up/70.);}else c*=1.12;
o=vec4(air(mix(vec3(.051,.027,.031),c,gw?max(v,.5):v),vP,V),gw?1.:0.);
#else
o=vec4(haze(mix(vec3(.051,.027,.031),c,gw?max(v,.5):v)),1);
#endif
}`;
  const GV = `#version 300 es
precision highp float;uniform highp sampler2D uT;${SIZE}${VIEW}out vec3 vP;void main(){int w=int(uSz.x+.5)/${CELL}+1;ivec2 g=ivec2(gl_VertexID%w,gl_VertexID/w);vP=vec3(vec2(g)*${CELL}.,texelFetch(uT,g,0).r);gl_Position=proj(vP);}`;
  const GF = `#version 300 es
precision highp float;in vec3 vP;out vec4 o;uniform float uPx;uniform sampler2D uG;${SHADE}
#ifdef RICH
float lm(vec2 p){return dot(texture(uG,p/uSz).rgb,vec3(.4,.45,.15));}
void main(){vec2 P=vP.xy;vec3 c=texture(uG,P/uSz).rgb,V=normalize(eye()-vP),LL=normalize(vec3(${L}));ivec2 f=ivec2(gl_FragCoord.xy/uPx);float di=((f.x+f.y)&1)==1?.25:-.25,far=clamp(1./gl_FragCoord.w/900.,0.,1.);
vec3 N=vec3(land(P-vec2(6,0))-land(P+vec2(6,0)),land(P-vec2(0,6))-land(P+vec2(0,6)),12);vec2 q=floor(P)+.5;
vec2 b=vec2(lm(q-vec2(1,0))-lm(q+vec2(1,0)),lm(q-vec2(0,1))-lm(q+vec2(0,1)))*-1.6+vec2(vn(q*.11+7.)-vn(q*.11+vec2(7.4,7)),vn(q*.11+3.)-vn(q*.11+vec2(3,3.4)))*.3+vec2(vn(P*.03)-vn(P*.03+vec2(.3,0)),vn(P*.03+5.)-vn(P*.03+vec2(5.,5.3)))*.7;
vec2 pl=smoothstep(.45,.6,pool(P));float hot=pl.g,w=pl.r,wet=uN.y*max(.3,smoothstep(.4,.52,vn(P*.021)*.7+vn(P*.07)*.3));
N=normalize(normalize(N)+vec3(b*(1.-far*.6)*(1.-w),0));float sh=min(soft(vP),cloud(P)),s=(dot(N,LL)-.852)*2.9;s=floor(s*9.+.5+di)/9.;c*=clamp(1.+s,.4,1.7);
c*=mix(vec3(.6,.66,.84),uJ*1.22,sh);c+=c*(vn(P*.012+40.)-.5)*.3;
float r=max(w,wet*.9),rip=0.;if(uN.y>0.&&far<.8)for(int i=0;i<2;i++){float z=11.+float(i)*6.;vec2 e=P/z+float(i)*.37,id=floor(e);float a=fract(uN.x*1.3+h1(id+float(i)*9.)),d=length(fract(e)-.3-.4*vec2(h1(id+3.),h1(id+7.)))*z;rip+=(1.-a)*step(abs(d-a*4.),.5)*step(.62,h1(id+floor(uN.x*1.3+h1(id+float(i)*9.))));}if(r>.01){vec2 k=q*.15;float t=uN.x;vec2 g=vec2(vn(k+vec2(t*.5,t*.2))-vn(k+vec2(t*.5+.35,t*.2)),vn(k*1.3+vec2(4.,t*-.45))-vn(k*1.3+vec2(4.,t*-.45+.35)));vec3 W=normalize(vec3(g*(w>wet?.6:.14),1)),R=reflect(-V,W);float fr=.1+.75*pow(1.-max(0.,dot(W,V)),3.);
vec3 sky=mix(uK.rgb*1.5+.05,uA*1.6+c*.9+.05,clamp(R.z*1.15,0.,1.));sky=mix(sky,c*1.7,.4);sky=mix(sky,uJ*.8,.35*(1.-cloud(P*.7-R.xy*120.))*uN.z);float gl=pow(max(0.,dot(R,normalize(LL*vec3(1,1,.55)+vec3(uR.y,-uR.x,0)*.45))),70.);gl=floor(gl*5.+.5+di)/5.*(w>wet?step(.45,vn(q*.31+vec2(t*.9,t))):1.);
c=mix(c,c*(w>wet?.95:.66),r);if(w>.01){float e=pl.r*(1.-smoothstep(.62,.95,pool(P).r)),fo=step(.56,vn(q*.16+vec2(t*.35,-t*.2)))*e;c=mix(c,vec3(.82,.88,.86)*sh,fo*.55);}c=mix(c,sky,floor(min(.85,fr*1.5)*r*10.+.5+di)/10.);c+=uJ*gl*(.3+.7*sh)*r*.8;c+=vec3(.3,.34,.4)*rip*r*.5;c=mix(c,mix(vec3(.34,.4,.5),uK.rgb,.25)*(.55+.8*vn(P*.05-R.xy*3.)),uN.y*(1.-w)*smoothstep(.45,.9,r)*min(.6,.14+fr));c+=lit(vP+vec3(W.xy*40.,0),normalize(W+vec3(0,0,.3)))*r*.45;}
vec3 al=c;c=night(c,vP,N)+ember(P)*(al+.08)*1.1*(1.-hot*.85);if(hot>.01){float k=vn(q*.05+vec2(uN.x*.12,uN.x*.05))*.6+vn(q*.13-uN.x*.1)*.4;k=floor(k*7.+.5+di)/7.;c=mix(c,mix(al*.9+vec3(.06,.01,0),vec3(1.05,.62,.2),smoothstep(.4,.8,k)*.85),hot*.5);}
c+=lit(vP,N)*(al+.1);o=vec4(air(mix(vec3(.051,.027,.031),c,fog(P)),vP,V),max(hot*.5,.24*smoothstep(.3,.8,r)));}
#else
void main(){vec3 c=texture(uG,vP.xy/uSz).rgb;vec3 N=normalize(vec3(land(vP.xy-vec2(6,0))-land(vP.xy+vec2(6,0)),land(vP.xy-vec2(0,6))-land(vP.xy+vec2(0,6)),12));ivec2 f=ivec2(gl_FragCoord.xy/uPx);float s=(dot(N,normalize(vec3(${L})))-.852)*3.4;s=floor(s*9.+.5+(((f.x+f.y)&1)==1?.25:-.25))/9.;c*=clamp(1.+s,.45,1.6);if(sun(vP)<.5)c=mix(vec3(.051,.027,.031),c,.5);c+=lit(vP,N)*(c+.1);o=vec4(haze(mix(vec3(.051,.027,.031),c,fog(vP.xy))),1);}
#endif
`;
  // Seen along the light, every point lands on its shadow on the ground; the map keeps the greatest height.
  const SV = `#version 300 es
layout(location=0)in vec3 aP;uniform vec3 uO;uniform vec4 uB;void main(){vec3 p=aP+uO;vec2 g=(p.xy-vec2(${(L[0] / L[2]).toFixed(5)},${(L[1] / L[2]).toFixed(5)})*p.z-uB.xy)/uB.zw;gl_Position=vec4(g,1.-2.*clamp(p.z+30.,0.,319.)/320.,1);}`;
  const SF = `#version 300 es
precision mediump float;void main(){}`;
  const PV = `#version 300 es
layout(location=0)in vec3 aP;void main(){gl_Position=vec4(aP.xy,0,1);}`;
  // Ink where something nearer cuts in front of what lies behind it.
  const PF = `#version 300 es
precision highp float;out vec4 o;uniform sampler2D uC;uniform highp sampler2D uD;uniform float uE,uPx;uniform vec4 uW,uQ;float d(ivec2 p){ivec2 z=textureSize(uD,0)-1;float v=texelFetch(uD,clamp(p,ivec2(0),z),0).r*2.-1.,n=uW.z,f=uW.w;return 2.*f*n/(f+n-v*(f-n));}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);int k=int(max(1.,uPx*.7));vec3 c=texelFetch(uC,p,0).rgb;float a=d(p),x=2.*a-d(p+ivec2(k,0))-d(p-ivec2(k,0)),y=2.*a-d(p+ivec2(0,k))-d(p-ivec2(0,k)),e=max(x,y)/max(1.,a*a/(uE*uE));if(e>5.)c=mix(c,vec3(.051,.027,.031),e>12.?.85:.5);
#ifdef RICH
vec2 S=vec2(textureSize(uC,0)),P=gl_FragCoord.xy;float sc=S.y/540.;
float ao=0.;for(int i=0;i<8;i++){float t=float(i)*2.4;ivec2 q=p+ivec2(vec2(cos(t),sin(t))*(3.+float(i))*sc*1.2);float D=a-d(q);ao+=smoothstep(1.5,7.,D)*(1.-smoothstep(14.,40.,D));}c*=1.-.055*ao;
if(uQ.x>.01){vec2 v=(P/S-.5);float m=dot(v,v)*4.*uQ.x;vec3 b=c;for(int i=1;i<8;i++)b+=texelFetch(uC,ivec2(clamp(P-v*S*m*.02*float(i),vec2(0),S-1.)),0).rgb;c=mix(c,b/8.,min(1.,m*3.));}
vec3 g=vec3(0);for(int i=0;i<20;i++){float t=float(i)*2.4,R=(1.5+float(i)*1.15)*sc;vec4 q=texelFetch(uC,clamp(p+ivec2(vec2(cos(t),sin(t))*R),ivec2(0),ivec2(S)-1),0);g+=q.rgb*smoothstep(.3,.75,q.a)*(1.-float(i)/24.);}float wt=texelFetch(uC,p,0).a;if(wt>.08&&wt<.27){vec3 w=vec3(0);for(int i=1;i<22;i++){float t=float(i);vec4 q=texelFetch(uC,clamp(p+ivec2(vec2(sin(P.y*.35+t)*1.6,t*8.5)*sc),ivec2(0),ivec2(S)-1),0);w+=q.rgb*step(.5,q.a)*(1.-t/22.);}c+=w*wt*.75;}c+=g*.06;{float t=max(c.r,max(c.g,c.b));if(t>.9){float k=.9+.1*(1.-exp((.9-t)*4.));c=mix(c*(k/t),vec3(k),min(.55,(t-.9)*.45));}}
float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,1.04);c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),.22)*1.08;vec2 v=P/S-.5;c*=1.-dot(v,v)*.42;c+=vec3(.012,.006,.018)*(1.-l);
#endif
o=vec4(c,1);}`;
  // Sky of the first person view: bands from the horizon up, with slow cloud.
  const SKF = `#version 300 es
precision highp float;out vec4 o;uniform vec4 uV,uR,uW;uniform vec3 uA,uH;uniform vec2 uS;uniform float uPx,uT;uniform vec4 uN;uniform vec3 uJ;uniform float uD;float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){ivec2 q=ivec2(gl_FragCoord.xy/uPx);vec2 s=(gl_FragCoord.xy/uS-.5)*uV.zw/uW.x;vec3 d=normalize(vec3(s.x*uR.x+(uR.z+s.y*uR.w)*uR.y,s.x*uR.y-(uR.z+s.y*uR.w)*uR.x,s.y*uR.z-uR.w));float di=((q.x+q.y)&1)==1?.5:-.5;

#ifdef RICH
vec2 az=normalize(d.xy);vec3 c0=mix(uH*1.12,uA,clamp(1.-pow(1.-max(d.z,0.),4.),0.,1.));float su=max(0.,dot(az,normalize(vec2(${L[0]},${L[1]}))));c0+=uJ*(pow(su,6.)*.3*pow(1.-clamp(d.z,0.,1.),5.));
if(d.z>0.){vec2 k=az*d.z;k=d.xy/(d.z+.16)*1.3+uT*vec2(.014,.006);float a=ns(k)*.55+ns(k*2.1+3.)*.28+ns(k*4.3)*.17,b=ns(k+vec2(${(L[0] * .35).toFixed(3)},${(L[1] * .35).toFixed(3)}))*.55+ns((k+vec2(-.12,.05))*2.1+3.)*.28+ns(k*4.3)*.17,m=smoothstep(.52,.68,a)*smoothstep(0.,.16,d.z);vec3 w=mix(uA*1.1+uH*.25,uJ*.62+uH*.5,clamp(.5+(a-b)*3.2,0.,1.));w=mix(w,uH*.45,smoothstep(.66,.95,a)*.7);c0=mix(c0,w,floor(m*8.+.5+di*.8)/8.);}
for(int i=0;i<3;i++){float j=float(i),h=uN.w*(.115-.03*j)*(.25+ns(az*(3.+j*2.)+j*11.)*.8+ns(az*(11.+j*7.)+j*5.)*.34+ns(az*43.+j)*.1)-.012;if(d.z<h&&d.z>-.06){float e=ns(az*(11.+j*7.)+j*5.)-ns(az*(11.+j*7.)+j*5.+.12);c0=mix(mix(uA*1.2,uH,.72-.24*j),uJ*.4,clamp(e*1.1,0.,.3));c0=mix(uH,c0,clamp(d.z/max(h,.01),0.,1.)*.75+.25);}}
if(uD>.4&&d.z>.1){vec2 k=floor(d.xy/(d.z+.4)*150.);float h=h2(k);if(h>.9965)c0+=vec3(.7,.75,.9)*uD*(h-.9965)*280.*clamp(1.4-length(c0)*4.,0.,1.);}
if(d.z<0.)c0=mix(c0,uH,clamp(-d.z*30.,0.,1.));o=vec4(floor(c0*40.+.5+di)/40.,0);return;
#endif
if(d.z<0.){o=vec4(mix(uH,vec3(.051,.027,.031),clamp(-d.z*3.,0.,.75)),1);return;}vec2 c=d.xy/(d.z+.12)*1.6+uT*.012;float v=ns(c)*.6+ns(c*2.3)*.4,t=clamp(1.-pow(1.-d.z,3.)+(v-.5)*.55*min(1.,d.z*5.),0.,1.);t=floor(t*12.+.5+di*.7)/12.;o=vec4(mix(uH,uA,t),1);}`;
  const SKY = { city: ['#140d18', '#5a3226'], forest: ['#10161a', '#4a5248'], arctic: ['#1a2634', '#8a9aa6'], beach: ['#141c28', '#7a6a5a'], waste: ['#1e0c0e', '#8a3a20'], mire: ['#10140e', '#4a5030'], necro: ['#100c14', '#4a3c48'], caldera: ['#140606', '#9a3410'], foundry: ['#120c0c', '#7a3a1c'], hive: ['#14060a', '#5c2a24'], salt: ['#2c3a46', '#a89c88'], orbit: ['#010104', '#0e111c'], fungal: ['#030b0c', '#12383a'], yard: ['#14100e', '#6a4a34'], glass: ['#0c1a20', '#5a8a80'] };
  // Effects: one quad each, from A to B (a ball when they are the same). Kinds: 0 rod of light, 1 fireball, 2 smoke, 3 glow (adds), 4 square spark, 5 orb, 6 metal rod.
  const XF = 14, XV = `#version 300 es
layout(location=0)in vec4 aA;layout(location=1)in vec4 aB;layout(location=2)in vec4 aC;layout(location=3)in vec2 aK;uniform float uPx;${CAM_}out vec2 vU;out float vI;flat out vec4 vC;flat out vec4 vK;
void main(){float D=uW.x,N=uW.y<1.?5.:uW.z*1.07;vec3 a=cam(aA.xyz),b=cam(aB.xyz);vC=aC;vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;bool rod=aA.xyz!=aB.xyz;gl_Position=vec4(2,2,2,1);if(a.z<N&&b.z<N)return;if(a.z<N)a=mix(b,a,(b.z-N)/(b.z-a.z));if(b.z<N)b=mix(a,b,(a.z-N)/(a.z-b.z));
vec2 A=a.xy*D/a.z,B=b.xy*D/b.z,d=B-A;float l=length(d);bool e=q.x>0.;vec3 c=e?b:a;float r=max(aA.w*D/c.z*(uW.y<1.?clamp((c.z-6.)/30.,.1,1.):1.),.55);d=rod&&l>.01?d/l:vec2(1,0);vec2 p=(e?B:A)+vec2(-d.y,d.x)*q.y*r;if(!rod||l<r)p+=d*q.x*r;
vU=rod?vec2(0,q.y):q;vI=1./c.z;vK=vec4(aK.x,aK.y,aB.w,aA.w);gl_Position=vec4(p*2./uV.zw,0,1);}`;
  const XS = `#version 300 es
precision highp float;precision highp int;in vec2 vU;in float vI;flat in vec4 vC;flat in vec4 vK;out vec4 o;uniform highp sampler2D uD;uniform float uPx,uT;uniform vec4 uW;
float h3(ivec3 p){uvec3 q=uvec3(p);uint h=q.x*374761393u+q.y*668265263u+q.z*1274126177u;h=(h^(h>>13))*1274126177u;return float(h^(h>>16))/4294967296.;}
float ns(vec3 p){ivec3 i=ivec3(floor(p));vec3 f=fract(p);f=f*f*(3.-2.*f);float v[4];for(int k=0;k<4;k++){ivec3 j=i+ivec3(0,k&1,k>>1);v[k]=mix(h3(j),h3(j+ivec3(1,0,0)),f.x);}return mix(mix(v[0],v[1],f.y),mix(v[2],v[3],f.y),f.z);}
void main(){int k=int(vK.x+.5);float e=dot(vU,vU),R=vK.w,ag=vK.z,w=1./vI,n=uW.z,f=uW.w,s=texelFetch(uD,ivec2(gl_FragCoord.xy),0).r*2.-1.;s=2.*f*n/(f+n-s*(f-n));if(k!=4&&e>1.)discard;
float z=sqrt(max(0.,1.-e)),g=w-(k==4?R:z*R);if(g>s)discard;ivec2 fc=ivec2(gl_FragCoord.xy/uPx);float di=(((fc.x+fc.y)&1)==1?.5:-.5),so=clamp((s-g)/max(2.,R*.6),0.,1.);vec3 c=vC.rgb,q=vec3(vU,z)*2.1+vec3(vK.y*61.,vK.y*17.,ag*2.+uT*.4+20.);
if(k==0||k==4){o=vec4(c*vC.a,vC.a);return;}
if(k==3){float a=(1.-e)*(1.-e);a=floor(a*7.+.5+di*.8)/7.;o=vec4(c*a*so*vC.a,0);return;}
if(k==5){float t=z+di*.1;o=vec4(t>.88?vec3(1):t>.68?mix(c,vec3(1),.6):t>.36?c:c*.55,1);return;}
if(k==6){float t=vU.y*.8+z*.5+di*.15;o=vec4(c*(t>.7?1.25:t>.1?.85:.45),1);return;}
float v=ns(q)*.62+ns(q*2.3)*.38;
if(k==1){float t=z*1.25+(v-.5)*1.7-ag*1.15+di*.12;if(t<.12+ag*.25)discard;o=vec4(t>1.02?mix(c,vec3(1),.92):t>.74?mix(c,vec3(1.,.95,.75),.6):t>.4?c:c*c*.75,1);return;}
float t=z+(v-.5)*1.1;if(t<.22+di*.12)discard;vec3 N=vec3(vU,z);float l=dot(N,vec3(-.5,.65,.57))+(v-.5)*.8+di*.16;c*=l>.62?1.5:l>.2?1.12:l>-.2?.82:.6;float a=vC.a*so*min(1.,(t-.1)*2.2);o=vec4(c*a,a);}`;
  function program(v, f) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error('Shader: ' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; return { p, u: k => u[k] ??= gl.getUniformLocation(p, k) }; }
  const texture = (f, w, h, i, t, y, a = gl.NEAREST) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, t, y, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, a], [gl.TEXTURE_MAG_FILTER, i], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
  const target = (c, d) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (c) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); else { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); } gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); return f; };
  function start() {
    meshes = {}; rows = new Map(); palN = 0; gB = null; fw = fh = 0; fbo = null;
    plain = null; prog = program(VS, FS); grd = program(GV, GF); shp = program(SV, SF); post = program(PV, PF); fxp = program(XV, XS); sky = program(PV, SKF); { const b = gl.createBuffer(); fxv = { b, v: gl.createVertexArray() }; gl.bindVertexArray(fxv.v); gl.bindBuffer(gl.ARRAY_BUFFER, b); let o = 0; [4, 4, 4, 2].forEach((k, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, XF * 4, o * 4); gl.vertexAttribDivisor(i, 1); o += k; }); gl.bindVertexArray(null); } gl.enable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE0);
    pal = texture(gl.RGBA8, 7, 512, gl.NEAREST, gl.RGBA, gl.UNSIGNED_BYTE); for (const m of [MAT.dark, MAT.gAmber, MAT.haz]) row(m);
    tile = mkCanvas(TL, TL); fogT = gT = hT = wT = grid = null; TW = 0;
    shT = texture(gl.DEPTH_COMPONENT24, SHM, SHM, gl.NEAREST, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT); sfb = target(null, shT);
    dyn = vao(gl.createBuffer()); const flat = a => { const b = gl.createBuffer(), v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return v; };
    quad = { g: null, s: flat([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]) };
  }
  // mapSize was called: the numbers now, the textures with the next picture (fits), and only if the size is another one.
  const sized = () => { GW = MAPW / CELL + 1; GH = MAPH / CELL + 1; FW = MAPW / 8; FH = MAPH / 8; }; sized();
  function fits() {
    if (TW === MAPW) return; TW = MAPW; for (const t of [fogT, gT, hT, wT]) if (t) gl.deleteTexture(t); if (grid) { gl.deleteVertexArray(quad.g); gl.deleteBuffer(grid); } gB = hB = wB = wT = null; gl.activeTexture(gl.TEXTURE0);
    fogC = mkCanvas(FW, FH); fogT = texture(gl.RGBA8, FW, FH, gl.LINEAR, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR); gT = texture(gl.RGBA8, MAPW, MAPH, gl.NEAREST, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR); hT = texture(gl.R16F, GW, GH, gl.LINEAR, gl.RED, gl.FLOAT, gl.LINEAR);
    const I = new Uint32Array((GW - 1) * (GH - 1) * 6), g = quad.g = gl.createVertexArray(); gridN = 0; for (let j = 0; j < GH - 1; j++) for (let i = 0; i < GW - 1; i++) { const a = j * GW + i; for (const k of [a, a + 1, a + GW, a + 1, a + GW + 1, a + GW]) I[gridN++] = k; } gl.bindVertexArray(g); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, grid = gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindVertexArray(null);
  }
  // The second set of programs, made the first time the rich picture is wanted. A device that cannot make them keeps the normal picture.
  let plain = null, richP = null, richBad = false, wT = null, wB = null, wRow = 0, wA = null, scat = null;
  function swap(on) {
    if (on && richBad) return false; if (!plain) { plain = [prog, grd, post, sky]; richP = null; scat = null; }
    if (on && !richP) try { const q = t => t.replace('300 es\n', '300 es\n#define RICH\n'); richP = [program(VS, q(FS)), program(GV, q(GF)), program(PV, q(PF)), program(PV, q(SKF))]; for (const p of richP) if (!gl.getProgramParameter(p.p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p.p)); } catch (e) { console.warn('3D view, rich picture', e); richBad = true; on = false; }
    [prog, grd, post, sky] = on ? richP : plain; return on;
  }
  // Where water lies, on the grid of the hills; read again a few rows a frame, because rivers rise.
  const WATER = new Set(['water', 'brine', 'oil']);
  function water(B) {
    if (!wT) { gl.activeTexture(gl.TEXTURE0); wT = texture(gl.RG8, GW, GH, gl.LINEAR, gl.RG, gl.UNSIGNED_BYTE, gl.LINEAR); wA = new Uint8Array(GW * GH * 2); wB = null; }
    const line = j => { for (let i = 0; i < GW; i++) { const t = B.terr(Math.min(MAPW - 1, i * CELL), Math.min(MAPH - 1, j * CELL)), k = (j * GW + i) * 2; wA[k] = WATER.has(t) ? 255 : 0; wA[k + 1] = t === 'lava' ? 255 : 0; } }; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, wT);
    if (wB !== B) { wB = B; wRow = 0; for (let j = 0; j < GH; j++) line(j); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RG, gl.UNSIGNED_BYTE, wA); } else { line(wRow); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, wRow, GW, 1, gl.RG, gl.UNSIGNED_BYTE, wA, wRow * GW * 2); wRow = (wRow + 1) % GH; } gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  }
  // Small stones, stalks and shards, none of them higher than a foot: looks only.
  const STREW = { city: ['conc', 'conc'], forest: ['rock', 'wood'], arctic: ['ice', 'rock'], beach: ['sandrock', 'rock'], waste: ['redrock', 'rock'], mire: ['moss', 'wood'], necro: ['rock', 'char'], caldera: ['basalt', 'char'], foundry: ['char', 'hull'], hive: ['gut', 'flesh'], salt: ['salt', 'rock'], orbit: ['hull', 'char'], fungal: ['fungus', 'moss'], yard: ['char', 'redrock'], glass: ['ice', 'char'] };
  function strew(B) {
    if (scat?.B === B) return scat; if (scat) gl.deleteBuffer(scat.b); const [a, b] = (STREW[B.cfg.biome] || STREW.waste).map(k => MAT[k] || MAT.rock), stalk = ['forest', 'mire', 'fungal'].includes(B.cfg.biome); n = 0; let k = 0;
    for (let i = 0; i < 1500 * MAPK * MAPK && k < 620 * MAPK * MAPK; i++) { const u = hash(i, 11), v = hash(i, 23), c = hash(i >> 3, 5), e = hash(i >> 3, 9), x = clamp(c * MAPW + (u - .5) * 190, 12, MAPW - 12), y = clamp(e * MAPH + (v - .5) * 190, 12, MAPH - 12), t = B.terr(x, y); if (['road', 'deep', 'lava', 'thin', 'ice'].includes(t) || t === 'slime' || WATER.has(t) || B.propAt(x, y)) continue; k++;
      const s = .7 + hash(i, 31) ** 2 * 2.2, h = hash(i, 41); model(x, y, 0, () => { G.at(h * 7, 0, 0, 0); if (stalk && h > .45) for (let j = 0; j < 3; j++) G.limb([j * 1.3 - 1.3, 0, 0], [j * 2.4 - 2.4, h * 2 - 1, 3 + s * 1.6], .5, .3, b); else { const M_ = h > .25 ? a : b; G.tube([0, 0, -.6], [s * .2, 0, s * .9], s * 1.5, s * .7, M_, 5 + (i & 1)); if (h > .5) G.tube([s * 1.7, s * .6, -.6], [s * 1.6, s * .5, s * .5], s * .8, s * .4, M_, 5); } }, B.land(x, y)); }
    scat = vao(gl.createBuffer()); gl.bindBuffer(gl.ARRAY_BUFFER, scat.b); gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, n), gl.STATIC_DRAW); scat.n = n / FLOATS; scat.B = B; return scat;
  }
  // Color of the sun, clouds and mountains of the place.
  const SUN = { city: [1.16, .98, .84], forest: [1.16, 1.04, .82], arctic: [1.08, 1.04, .98], beach: [1.2, 1.04, .82], waste: [1.13, 1, .86], mire: [1.06, 1.04, .8], necro: [1.02, .96, 1.04], caldera: [1.26, .88, .68], foundry: [1.2, .92, .74], hive: [1.16, .88, .82], salt: [1.18, 1.08, .92], orbit: [1.12, 1.1, 1.08], fungal: [.86, 1.1, 1.12], yard: [1.2, .98, .78], glass: [1.02, 1.1, 1.12] }, PEAK = { orbit: 0, beach: .45, salt: .55, city: .6 };
  const wetOf = B => /^(acid|storm)$/.test(B.cfg.weather) && !['orbit', 'caldera'].includes(B.cfg.biome) ? 1 : 0;
  // True when this device can show the 3D view. Tried once, on first use.
  function ok() {
    if (gl) return !gl.isContextLost(); if (dead) return false; cv = document.querySelector('#gl');
    try { gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw Error('WebGL2 is missing'); start(); } catch (e) { console.warn('3D view: ' + e.message); dead = true; gl = null; return false; }
    cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { try { start(); } catch (e) { dead = true; gl = null; } }); return true;
  }
  // ----- ground: footprints, craters and rubble are painted on B.ground; only the tiles they touch are sent again -----
  // Height of the ground, looks only: hills by biome, level sites under buildings, water, ice and lava sunk below their banks. Made once per battle from its seed, so both players of an online battle see the same land.
  const HILL = { city: 10, forest: 48, arctic: 46, beach: 32, waste: 56, mire: 18, necro: 32, caldera: 44, foundry: 8, hive: 36, salt: 6, orbit: 5, fungal: 34, yard: 12, glass: 26 }, PITS = { glass: 8,  waste: 9, necro: 6, caldera: 5, arctic: 4 };
  function hills(B) {
    const b = B.cfg.biome, N = GW * GH, A = HILL[b] ?? 20, sd = (B.seed || 0) + 31; let w = new Float32Array(N), t = new Float32Array(N); const h = new Float32Array(N), d = new Float32Array(N), sm = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
    for (let j = 0, k = 0; j < GH; j++) for (let i = 0; i < GW; i++, k++) { const q = B.terr(i * CELL, j * CELL); w[k] = q === 'water' || q === 'ice' || q === 'lava' || q === 'deep' ? 1 : 0; d[k] = w[k] ? 0 : 1e4; h[k] = A * sm((vnoise(i / 27, j / 27, sd) * .78 + vnoise(i / 11, j / 11, sd + 5) * .22 - .12) * 1.25); }
    for (let i = 0; i < (PITS[b] || 0) * MAPK * MAPK; i++) dig(h, null, 140 + hash(i, 1, sd | 0) * (MAPW - 280), 140 + hash(i, 2, sd | 0) * (MAPH - 280), 46 + hash(i, 3, sd | 0) * 38, 7 + hash(i, 4, sd | 0) * 3);
    // Level sites: near a building its own height counts most.
    const S = new Float32Array(N), T = new Float32Array(N); for (const o of B.props) if (!o.p.tree && o.w > 22) { const a = o.w / 2 + 6, c = o.d / 2 + 6, F = 40, z = h[clamp(Math.round(o.y / CELL), 0, GH - 1) * GW + clamp(Math.round(o.x / CELL), 0, GW - 1)]; for (let j = Math.max(0, Math.ceil((o.y - c - F) / CELL)); j < GH && j * CELL < o.y + c + F; j++) for (let i = Math.max(0, Math.ceil((o.x - a - F) / CELL)); i < GW && i * CELL < o.x + a + F; i++) { const e = Math.hypot(Math.max(0, Math.abs(i * CELL - o.x) - a), Math.max(0, Math.abs(j * CELL - o.y) - c)) / F; if (e >= 1) continue; const u = e ? (1 - e) ** 2 / e : 1e3; S[j * GW + i] += u; T[j * GW + i] += u * z; } }
    for (let k = 0; k < N; k++) if (S[k]) h[k] = (h[k] + T[k]) / (1 + S[k]);
    // Neighbouring sites of different height would leave a cliff between them: ease anything steeper than about 30 degrees.
    for (let n = 0; n < 8; n++) for (let j = 0, k = 0; j < GH; j++) for (let i = 0; i < GW; i++, k++) for (const m of [i ? k - 1 : k, j ? k - GW : k]) { const e = h[k] - h[m], x = (Math.abs(e) - 4.6) / 2; if (x > 0) { const q = e > 0 ? x : -x; h[k] -= q; h[m] += q; } }
    // Distance from the nearest water, there and back, then banks.
    const go = (k, m, c) => { if (d[m] + c < d[k]) d[k] = d[m] + c; }; for (let j = 0, k = 0; j < GH; j++) for (let i = 0; i < GW; i++, k++) { if (i) go(k, k - 1, 1); if (j) { go(k, k - GW, 1); if (i) go(k, k - GW - 1, 1.4); if (i < GW - 1) go(k, k - GW + 1, 1.4); } } for (let j = GH - 1, k = N - 1; j >= 0; j--) for (let i = GW - 1; i >= 0; i--, k--) { if (i < GW - 1) go(k, k + 1, 1); if (j < GH - 1) { go(k, k + GW, 1); if (i) go(k, k + GW - 1, 1.4); if (i < GW - 1) go(k, k + GW + 1, 1.4); } }
    for (let n = 0; n < 2; n++) { for (let j = 0, k = 0; j < GH; j++) for (let i = 0; i < GW; i++, k++) { const a = i ? k - 1 : k, c = i < GW - 1 ? k + 1 : k, e = j ? -GW : 0, f = j < GH - 1 ? GW : 0; t[k] = (w[k] * 4 + (w[a] + w[c] + w[k + e] + w[k + f]) * 2 + w[a + e] + w[c + e] + w[a + f] + w[c + f]) / 16; } [w, t] = [t, w]; }
    for (let k = 0; k < N; k++) h[k] = (h[k] + 2) * sm((d[k] - 1) / 15) - 9 * w[k]; B.hz = h; B.h0 = h.slice(); B.hw = w; B.dirt = true; for (const q of B.dents || []) crater(B, ...q); return h;
  }
  // A bowl with a raised rim.
  function dig(h, B, x, y, r, z) {
    const R = r * 1.45, near = B ? B.props.filter(o => o.hp > 0 && !o.p.tree && o.w > 22 && Math.abs(o.x - x) < o.w / 2 + R && Math.abs(o.y - y) < o.d / 2 + R) : [];
    for (let j = Math.max(0, Math.ceil((y - R) / CELL)); j < GH && j * CELL < y + R; j++) for (let i = Math.max(0, Math.ceil((x - R) / CELL)); i < GW && i * CELL < x + R; i++) { const X = i * CELL, Y = j * CELL, k = j * GW + i, e = Math.hypot(X - x, Y - y) / r; if (e >= 1.45 || (B && (B.hw[k] > .15 || near.some(o => Math.abs(X - o.x) < o.w / 2 + 5 && Math.abs(Y - o.y) < o.d / 2 + 5)))) continue; h[k] += e < 1 ? z * (e * e * 1.25 - 1) : z * .25 * (1.45 - e) / .45; if (B) h[k] = clamp(h[k], B.h0[k] - 11, B.h0[k] + 4); }
  }
  const crater = (B, x, y, r) => { dig(B.hz, B, x, y, Math.max(12, r * 1.5), Math.min(9, r * .42)); B.dirt = true; };
  const at = (a, x, y) => { const X = clamp(x / CELL, 0, GW - 1.001), Y = clamp(y / CELL, 0, GH - 1.001), i = X | 0, j = Y | 0, u = X - i, v = Y - j, k = j * GW + i; return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + GW] * (1 - u) + a[k + GW + 1] * u) * v; };
  function ground(B) {
    B.land(0, 0); if (hB !== B || B.dirt) { hB = B; B.dirt = false; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, hT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RED, gl.FLOAT, B.hz); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gT);
    if (gB !== B) {
      gB = B; dirty = new Set(); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, B.ground); const g = B.gx, W = Math.ceil(MAPW / TL), mark = (x, y, w, h) => { if (gB !== B) return; for (let j = Math.max(0, y / TL | 0); j <= (y + h) / TL && j * TL < MAPH; j++) for (let i = Math.max(0, x / TL | 0); i <= (x + w) / TL && i < W; i++) dirty.add(j * W + i); };
      g.mark = mark; // Battle.mirror calls it after every stroke
    }
    let k = 6; const W = Math.ceil(MAPW / TL), t = tile.getContext('2d', { willReadFrequently: true }); for (const i of dirty) { if (!k--) break; dirty.delete(i); const x = i % W * TL, y = (i / W | 0) * TL; t.drawImage(B.ground, -x, -y); const w = Math.min(TL, MAPW - x), h = Math.min(TL, MAPH - y); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, t.getImageData(0, 0, w, h)); }
  }
  function fog(B) {
    const f = fogC.getContext('2d'), k = FW / MAPW; f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, FW, FH);
    if (!B.spec) { f.fillStyle = '#000'; f.globalAlpha = .5; f.fillRect(0, 0, FW, FH); f.globalAlpha = .68; f.drawImage(B.fogM, 0, 0, 72 * MMK * k, 54 * MMK * k); f.globalAlpha = 1; f.globalCompositeOperation = 'destination-out'; for (const e of B.eyes()) { const r = Math.round(e.st.sens); f.drawImage(fogHole(r), (e.x - r) * k, (e.y - r) * k, r * 2 * k, r * 2 * k); } B.beams_(f, k); }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fogT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, fogC);
  }
  // Everything that moves goes into one buffer each frame.
  // In first person your own body only throws its shadow; its guns hang left and right in the view, turned as torso and arms are.
  const tips = [];
  function arms(B) {
    const m = B.me, [c, s, C, S] = B.eye(), [F] = B.lens(), hx = B.lw / 2 / F * B.mag, hy = B.lh / 2 / F * B.mag, up = [s * S, -c * S, C], fw = [s * C, -c * C, -S], ez = B.eyeZ, bob = Math.sin(m.phase) * (m.stride < .08 ? 0 : .5) * B.ui.shake(), N = [0, 0]; tips.length = 0;
    m.mts.forEach((g, i) => {
      if (m.str[g.comp] <= 0) return; const q = g.comp[0] === 'L' ? 0 : g.comp[0] === 'R' ? 1 : N[1] <= N[0] ? 1 : 0, j = N[q]++, e = q ? 1 : -1; if (j > 3) return; const a = clamp(angDiff(m.torso + (g.comp[1] === 'A' ? m.arm : 0), B.yaw - Math.PI / 2), -.7, .7), ca = Math.cos(a), sa = Math.sin(a), K = .42, X = 20, Y = e * (hx * X * .47 + (j & 1) * 2.8), Z = -hy * X * .72 + (j >> 1) * 2.4 + bob * e * .5;
      const T = tilt = p => { const u = p[0] * K * 1.7, v = p[1] * K, x = X + u * ca - v * sa, y = Y + u * sa + v * ca, z = Z + p[2] * K; return [fw[0] * x + c * y + up[0] * z, fw[1] * x + s * y + up[1] * z, fw[2] * x + up[2] * z]; }; model(B.cam.x, B.cam.y, 0, () => { G.dmg(m.dmgState()[g.comp] || 0, 3); drawGun({ ...g, x: 0, y: 0, z: 0 }, m.pal, m.w[i]?.kick || 0); }, ez); tilt = null; const t = T([g.len + 1, 0, 0]); tips[i] = [B.cam.x + t[0], B.cam.y + t[1], ez + t[2] - B.land(B.cam.x + t[0], B.cam.y + t[1])];
    });
  }
  function movers(B, see) {
    n = 0; const foot = (B, m, ch) => ch.war && ch.war !== 'leg' && B.war ? B.land(B.war.D.loose && !B.war.D.level ? m.x : B.war.hull.x, B.war.D.loose && !B.war.D.level ? m.y : B.war.hull.y) : B.land(m.x, m.y) - (ch.fly || B.cfg.biome === 'arctic' ? 0 : 6 * at(B.hw, m.x, m.y)); const body = m => model(m.x, m.y, m.flash > .5 ? 64 : 0, () => meshMech(m.ch, m.mts, m.pal, { n: m.n, tk: m.lo.tk, wind: B.t * (m.ch.drones ? 4 : 5) / 6 * TAU, open: m.hatch, leg: m.leg, torso: m.torso, armL: m.arm, armR: m.arm, phase: m.stride < .08 ? 0 : m.phase, stride: m.stride < .08 ? 0 : 1, dep: m.dep || 0, crouch: m.crouch + (m.dep || 0) * 4, dmg: m.dmgState(), curl: m.curl > 0, ten: m.ten ? 9 : 0, kick: m.w.map(w => w.kick) }), foot(B, m, m.ch) + (m.hop || 0)); for (const m of B.mechs) if (!m.dead && !(B.fp && !B.pic && m === B.me) && (m.vis || B.spec || !m.side) && see(m.x, m.y, m.ch.war || m.ch.sail ? 130 : 60)) body(m);
    for (const w of B.wrecks) if (w.st && see(w.x, w.y, 60)) model(w.x, w.y, 0, () => meshMech(w.m.ch, w.m.mts, w.pal, w.st), foot(B, w, w.m.ch));
    const disc = (x, y, r, z, m) => model(x, y, 0, () => G.tube([0, 0, 0], [0, 0, z + .8], r, r * .97, m, 12), null); for (const p of B.pools) { const r = p.r * Math.min(1, p.t); if (r > 1) { disc(p.x, p.y, r, .5, MAT.moss); disc(p.x, p.y, r * .7, .9, MAT.gGreen); } }
    if (!B.pic) for (const w of B.wrecks) if (!w.done && see(w.x, w.y, 40)) model(w.x, w.y, 0, () => { G.at(B.t, 0, 0, 44 + Math.sin(B.t * 4) * 3); G.box(0, 0, 0, 10, 8, 8, MAT.brass, 'p'); }, B.land(w.x, w.y));
    own[0] = own[1] = n / FLOATS; if (B.fp && !B.pic) { body(B.me); own[1] = n / FLOATS; arms(B); }
    gl.bindBuffer(gl.ARRAY_BUFFER, dyn.b); gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, n), gl.DYNAMIC_DRAW); dyn.n = n / FLOATS;
  }
  // Shots, blasts, smoke and fire of this frame, and the lights they throw on ground, walls and mechs.
  const cols = new Map(), rgb = c => { let v = cols.get(c); if (!v) { if (cols.size > 400) cols.clear(); v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255); cols.set(c, v); } return v; };
  let list = [], lamps = [];
  // Heights count from the ground. A long ray is cut in pieces that keep clear of a hill in between: the rules know no hills, so it must not seem to end there.
  const rod = (k, x, y, z, X, Y, Z, r, c, a = 1, age = 0, seed = 0) => {
    const A = z + LB.land(x, y), B = Z + LB.land(X, Y), C = rgb(c), m = Math.min(40, Math.hypot(X - x, Y - y) / 20 | 0); if (m < 2) return list.push([x, y, A, r, X, Y, B, age, ...C, a, k, seed]);
    let p = [x, y, A]; for (let i = 1; i <= m; i++) { const u = lerp(x, X, i / m), v = lerp(y, Y, i / m), q = [u, v, i < m ? Math.max(lerp(A, B, i / m), LB.land(u, v) + 5) : B]; list.push([...p, r, ...q, age, ...C, a, k, seed]); p = q; }
  }, ball = (k, x, y, z, r, c, a, age, seed) => { if (r > .2) rod(k, x, y, z, x, y, z, r, c, a, age, seed); }, lamp = (x, y, z, r, c, a = 1) => lamps.push([x, y, z + LB.land(x, y), r, c, a]);
  function shot(B, s) {
    const D = s.D, x = s.x, y = s.y, z = s.z + (s.up || 0) / .72, c = Math.cos(s.a), q = Math.sin(s.a), tail = (k, a, b, r, col, al) => rod(k, x - c * a, y - q * a, z, x - c * b, y - q * b, z, r, col, al), glow = (r, col, a) => { ball(3, x, y, z, r, col, a); lamp(x, y, z, r * 3.2, col, a); };
    if (s.lob) {
      if (D.orb) { ball(5, x, y, z, 9, D.orb); return glow(20, D.orb, .5); } const f = clamp(s.d / s.lob, .02, .98), v = Math.PI * (s.up / .72 / Math.sin(f * Math.PI)) * Math.cos(f * Math.PI) / s.lob, l = (D.type === 'M' ? 7 : 6) / Math.hypot(1, v), r = D.type === 'M' ? 1.8 : 2.8;
      rod(6, x - c * l, y - q * l, z - v * l, x + c * l, y + q * l, z + v * l, r, D.type === 'M' ? '#c8bfa8' : '#8a7a5c'); ball(1, x - c * l * 1.2, y - q * l * 1.2, z - v * l * 1.2, r * 1.6, '#f0a030', 1, .1, s.d % 7 / 7); return glow(12, '#f0a030', .5);
    }
    if (D.kind === 'flame') { const f = s.d / s.rng, r = 3 + f * 8; ball(1, x, y, z + f * 3, r, f < .65 ? '#f0a030' : '#d8641e', 1, f * .7, s.x * .37 % 1); if (s.d % 3 < 1) glow(r * 2, '#f08020', .25); }
    else if (D.bone) { tail(6, 8, 0, 1.3, '#a08878'); tail(0, 5, 0, .6, '#e8dcc0'); }
    else if (D.kind === 'missile') { const l = 3 + D.g * 2; tail(6, l, 0, D.g > 3 ? 2.2 : 1.3, D.c || '#c8bfa8'); ball(1, x - c * (l + 1.5), y - q * (l + 1.5), z, D.g > 3 ? 3.4 : 2.3, '#f0a030', 1, .1, B.t * 9 % 1); ball(3, x - c * l, y - q * l, z, 9 + D.g, '#f0a030', .6); lamp(x, y, z, 34, '#f0a030', .6); }
    else if (D.orb) { ball(5, x, y, z, 5 + Math.sin(B.t * 20 + s.d) * 1.5, D.orb); if (D.acid) ball(5, x - c * 10, y - q * 10, z, 2, D.orb); glow(15, D.orb, .5); }
    else if (D.plasma) { ball(5, x, y, z, 5.5, '#74d85a'); glow(17, '#74d85a', .6); }
    else if (D.scope) { tail(0, 30, 0, .6, '#8a7a5c', .8); tail(0, 14, 0, D.g > 3 ? 1.5 : 1, '#fff4d8'); }
    else if (D.rail) { tail(0, 34, 0, 1.6, '#58b6e8', .8); tail(0, 26, 0, .7, '#ffffff'); glow(12, '#58b6e8', .5); }
    else { const l = 2 + D.g * 1.8, r = Math.max(1, D.g - 1) / 2; tail(0, l * 2, l, r * .8, '#d0701c', .8); tail(0, l, 0, r, '#fff0b8'); if (D.g > 2) glow(5 + D.g * 2, '#f0a030', .4); }
  }
  function part(p) {
    const f = p.t / p.l, { x, y, z, s } = p, q = p.q ??= Math.random(); if (f < 0 || f >= 1) return;
    if (p.k === 'px') ball(4, x, y, z, Math.max(.6, s / 2), p.c, 1); else if (p.k === 'smoke') { ball(2, x, y, z, s * (.75 + f * .95), p.c, .8 * (1 - f), f, q); if (V3.rich) ball(2, x + (q - .5) * s * 1.6, y + s * .3, z + s * (.5 + f), s * (.6 + f * 1.1), p.c, .4 * (1 - f), f, q + .37); } else if (p.k === 'fire') { ball(1, x, y, z, s * (1.25 - f * .7), '#f0a030', 1, f * .8, q); if (q < .3) lamp(x, y, z, 40, '#f08020', .5 * (1 - f)); }
    else if (p.k === 'flash') ball(5, x, y, z, s, p.c); else if (p.k === 'light') { ball(3, x, y, Math.max(z, LIFT / .72), s, p.c, .55 * (1 - f)); lamp(x, y, Math.max(z, 12), s * 1.7, p.c, 1 - f); }
    else if (p.k === 'boom') {
      if (V3.rich && s > 9) for (let i = 0, N = Math.min(38, s | 0); i < N; i++) { const a = i * 2.4 + q * 40, u = hash(i, q * 999 | 0), d = s * (.5 + u * 2.6) * (1 - (1 - f) ** 2), X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d, Z = z + s * (1.1 + u) * f * 1.7 - s * 3 * f * f; if (Z > -2) { const b = d - s * .28 * (1 - f); rod(0, x + Math.cos(a) * b, y + Math.sin(a) * b, Z + s * .1 * (f - .3), X, Y, Z, 1.5 * (1 - f) + .35, i % 3 ? '#ff9a30' : '#ffe08a', 1 - f * f); if (i < 5) ball(3, X, Y, Z, 7 * (1 - f) + 2, '#ff8a28', .7 * (1 - f)); } }
      if (V3.rich && s > 14) { ball(3, x, y, z + s * .5, Math.min(150, s * 3.4) * (1 - f * .4), '#ff7a28', .5 * (1 - f)); for (let i = 0; i < 5; i++) { const a = i * 1.26 + q * 7; ball(2, x + Math.cos(a) * s * (.3 + f), y + Math.sin(a) * s * (.3 + f), z + s * (.2 + f * .9) + i * 2, s * (.35 + f * .55), i % 2 ? '#4a4038' : '#6a5a4c', .45 * clamp(f * 3 - .9, 0, 1) * (1 - f), f, q + i * .2); } }
      const c = p.c || '#f0a030', R = Math.min(30, s * .85); if (f < .6) { ball(3, x, y, z, Math.min(110, s * 1.9), c, .75 * (1 - f)); } lamp(x, y, z + 6, Math.min(210, s * 4), c, 1.5 * (1 - f));
      for (let i = 0; i < (s > 14 ? 6 : 1); i++) { const a = i * 2.4 + q * 9, d = i ? s * (.3 + f * .3) : 0, g = clamp(f * 1.2 - i * .05, 0, .99); ball(1, x + Math.cos(a) * d, y + Math.sin(a) * d, z + (i ? (i % 3) * s * .22 - s * .05 : 0) + f * s * .4, R * (.55 + g * .6) * (i ? .72 : 1), c, 1, g, q + i * .13); }
    }
  }
  function effects(B, see, V) {
    const [c, s_, CS, SN] = B.eye(), D = B.lens()[1] + (B.fp ? B.eyeZ * SN : 0);
    list = []; lamps = []; const E = LIFT / .72; for (const s of B.shots) if (s.wait <= 0 && see(s.x, s.y, 60 + (s.up || 0))) shot(B, s); for (const p of B.parts) if (p.k !== 'fall' && see(p.x, p.y, 110)) part(p);
    for (const m of B.mechs) if (!m.dead) { for (const [i, w] of m.w.entries()) if (w.beam > 0 && w.vis) { const p = B.fp && !B.pic && m === B.me && tips[i], v = p ? { ...w.vis, x: p[0], y: p[1], z: p[2] } : w.vis, g = Math.min(5, w.d.g + (B.t * 30 & 1)); rod(0, v.x, v.y, v.z, v.X, v.Y, E, g * .85, w.d.c, .45); rod(0, v.x, v.y, v.z, v.X, v.Y, E, g / 2, w.d.c); rod(0, v.x, v.y, v.z, v.X, v.Y, E, Math.max(.5, g / 2 - .9), '#fff4d8'); for (const [X, Y, Z] of [[v.x, v.y, v.z], [v.X, v.Y, E]]) { ball(3, X, Y, Z, 8 + g * 2, w.d.c, .8); lamp(X, Y, Z, 45, w.d.c, .8); } } if (m.weldT && B.t - m.weldT.t < .1 && (m.vis || B.spec || !m.side)) { const e = m.weldT.e, X = e.x + Math.sin(B.t * 9) * 7, Z = e.hgt * .4 / .72; rod(0, m.x, m.y, 20, X, e.y, Z, .6, '#a8f0c8'); ball(3, X, e.y, Z, 8, '#a8f0c8', .8); } }
    const chain = (pts, c, r, C, R) => { for (let i = 1; i < pts.length; i++) { rod(0, ...pts[i - 1], ...pts[i], r, c, .9); rod(0, ...pts[i - 1], ...pts[i], R, C); } }, arc = (x, y, z, r, a, b, n, c, w, al) => { for (let i = 0; i < n; i++) { const u = lerp(a, b, i / n), v = lerp(a, b, (i + 1) / n); rod(0, x + Math.cos(u) * r, y + Math.sin(u) * r, z, x + Math.cos(v) * r, y + Math.sin(v) * r, z, w, c, al); } };
    for (const b of B.beams) {
      const f = 1 - b.t / b.T; if (b.ring) { arc(b.x, b.y, 10, b.r * f, 0, TAU, 40, b.c, 2, 1 - f * .7); arc(b.x, b.y, 10, b.r * f * .86, 0, TAU, 40, '#ffffff', .9, 1 - f * .7); lamp(b.x, b.y, 14, b.r * 1.2, b.c, 1 - f); }
      else if (b.zap) { const P = [[b.x, b.y, b.z]]; for (let i = 1; i < 8; i++) { const q = i < 7 ? 7 : 0; P.push([lerp(b.x, b.X, i / 7) + $rand(-q, q), lerp(b.y, b.Y, i / 7) + $rand(-q, q), lerp(b.z, E, i / 7) + $rand(-q, q) * .7]); } chain(P, '#58b6e8', 1.5, '#e4f6ff', .5); lamp(b.X, b.Y, E, 60, '#58b6e8', 1); }
      else { const a = b.a - .85, e = a + 1.7 * Math.min(1, f + .1); arc(b.m.x, b.m.y, 19, b.r, a, e, 12, '#ffe9b8', 1.6, 1 - f * .5); arc(b.m.x, b.m.y, 19, b.r - 4, a, e, 12, '#f0a030', 1, .7 - f * .5); }
    }
    for (const s of B.sky) if (see(s.x, s.y, 260)) {
      const f = clamp(s.t / 1.3, 0, 1), r = s.k === 'rock' ? 5 : 3; if (s.t > 0) { if (s.k !== 'bolt' && s.k !== 'maw' && f < .45) { const h = f / .45 * 260, x = s.x + h * .4; rod(0, x + 16, s.y, h + 47, x, s.y, h, r * .7, '#ff7a28', .8); ball(s.k === 'rock' ? 2 : 5, x, s.y, h + r, r * 1.5, s.k === 'rock' ? '#4a342c' : '#ffd890', 1, 0, .3); ball(3, x, s.y, h, 24, '#ff7a28', .7); lamp(x, s.y, h, 90, '#ff7a28', 1); } }
      else if (s.k === 'bolt') { const P = []; for (let i = 0; i < 9; i++) P.push(i === 8 ? [s.x, s.y, 0] : [s.x + (hash(i, s.x | 0) - .5) * 44, s.y + (hash(i, 7) - .5) * 20, 290 * (1 - i / 8)]); chain(P, '#8ab8ff', 2, '#ffffff', 1); lamp(s.x, s.y, 20, 200, '#8ab8ff', 2); }
    }
    // Far to near: depth along the view, at the middle of each piece.
    for (const e of list) e[14] = D - (((e[1] + e[5]) / 2 - V[1]) * c - ((e[0] + e[4]) / 2 - V[0]) * s_) * CS - (e[2] + e[6]) / 2 * SN - (e[12] === 6 ? 0 : .5); list.sort((a, b) => b[14] - a[14]); fn = Math.min(list.length, 6000); if (fx.length < fn * XF) fx = new Float32Array(fn * XF * 2); for (let i = 0; i < fn; i++) for (let j = 0; j < XF; j++) fx[i * XF + j] = list[i][j];
    lamps.sort((a, b) => b[3] * b[5] - a[3] * a[5]); lamps.length = Math.min(6, lamps.length);
  }
  const fails = () => { dead = true; gl = null; };
  function render(B, ox_, oy_) {
    fits(); LB = B; const V0 = [ox_ + B.lw / 2, oy_ + B.lh / 2], rich = swap(!!V3.rich), wet = rich ? wetOf(B) : 0, sunC = SUN[B.cfg.biome] || SUN.waste, dim = 1, peak = PEAK[B.cfg.biome] ?? 1, more = (p, a) => { gl.uniform4f(p.u('uN'), B.t % 2000, wet, B.cfg.biome === 'orbit' ? 0 : wet ? .5 : .36, peak); gl.uniform3f(p.u('uJ'), ...sunC.map((v, i) => (wet ? lerp(v, [.9, .95, 1.04][i], .6) : v) * dim)); gl.uniform3f(p.u('uA'), ...a); gl.uniform1i(p.u('uM'), 4); gl.uniform1f(p.u('uD'), B.dark || 0); if (B.dark) { gl.uniform4fv(p.u('uE'), bm); gl.uniform2fv(p.u('uEr'), br_); } }, bm = new Float32Array(16), br_ = new Float32Array(8); V3.on = rich; if (rich && B.dark) B.mechs.filter(e => e.lit && !e.dead && !e.owner && (e.vis || !e.side || B.spec)).sort((a, b) => Math.hypot(a.x - V0[0], a.y - V0[1]) - Math.hypot(b.x - V0[0], b.y - V0[1])).slice(0, 4).forEach((e, i) => { bm.set([e.x, e.y, Math.cos(e.torso), Math.sin(e.torso)], i * 4); br_.set([B.beamR(e) * 1.15, B.land(e.x, e.y) + 34], i * 2); });
    const w = cv.width, h = cv.height, V = [ox_ + B.lw / 2, oy_ + B.lh / 2, B.lw, B.lh], px = Math.max(1, h / B.lh * B.zoom), W4 = B.lens(), eZ = B.fp ? B.eyeZ : 0, cam = p => { gl.uniform4f(p.u('uV'), ...V); gl.uniform4f(p.u('uR'), ...R); gl.uniform4f(p.u('uW'), ...W4); gl.uniform1f(p.u('uZ'), eZ); };
    if (w !== fw || h !== fh) { fw = w; fh = h; for (const t of [colT, depT]) if (t) gl.deleteTexture(t); if (fbo) gl.deleteFramebuffer(fbo); gl.activeTexture(gl.TEXTURE0); colT = texture(gl.RGBA8, w, h, gl.NEAREST, gl.RGBA, gl.UNSIGNED_BYTE); depT = texture(gl.DEPTH_COMPONENT24, w, h, gl.NEAREST, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT); fbo = target(colT, depT); }
    const q = B.fp ? [-1, 1].map(i => [V[0] + Math.sin(B.yaw) * 240 + i * 330, V[1] - Math.cos(B.yaw) * 240 + i * 330]) : [B.unscr(0, 0), B.unscr(B.lw, 0), B.unscr(0, B.lh), B.unscr(B.lw, B.lh)], x0 = Math.max(-60, Math.min(...q.map(p => p[0]))), x1 = Math.min(MAPW + 60, Math.max(...q.map(p => p[0]))), y0 = Math.max(-60, Math.min(...q.map(p => p[1]))), y1 = Math.min(MAPH + 60, Math.max(...q.map(p => p[1]))), R = B.eye(), D = W4[1], turn = (x, y) => [x * R[0] + y * R[1], y * R[0] - x * R[1]];
    const see = (x, y, r) => { r += 30; const [X, Y] = turn(x - V[0], y - V[1]); if (B.fp) return Math.abs(X) < V[2] / 2 * Math.max(0, -Y) / W4[0] + r * 1.4 && Y < r; const w = Math.max(D * .15, D - Y * R[2]) / D; return Math.abs(X) < V[2] / 2 * w + r && Y * R[3] > -V[3] / 2 * w - r && Y * R[3] < V[3] / 2 * w + r * 1.6; };
    ground(B); fog(B); if (rich) { water(B); strew(B); } movers(B, see); effects(B, see, V); const lp = new Float32Array(24), lc = new Float32Array(18); lamps.forEach((l, i) => { lp.set(l.slice(0, 4), i * 4); lc.set(rgb(l[4]).map(v => v * l[5]), i * 3); });
    const L_ = [], eyes = B.mechs.filter(m => !m.dead && (m.vis || B.spec || !m.side)); for (const o of B.props) if (see(o.x, o.y, 110 + (o.p.far || 0))) { const br = B.ruin(o), a = Math.abs(R[0]), b = Math.abs(R[1]), hide = !B.fp && o.p.h > 30 && eyes.some(m => { const [X, Y] = turn(m.x - o.x, m.y - o.y); return Y < 0 && Y > -o.p.h * R[2] / R[3] - (o.w * b + o.d * a) / 2 - 6 && Math.abs(X) < (o.w * a + o.d * b) / 2 + m.r; }); L_.push([propMesh(o.k, o.v, br), o.x, o.y, B.land(o.x, o.y) + (o.up || 0), hide]); }
    for (const p of B.parts) if (p.k === 'fall' && p.t >= 0) L_.push([propMesh(p.o.k, p.o.v, true), p.o.x + Math.sin(p.t * 60), p.o.y, B.land(p.o.x, p.o.y) - ((p.t / p.l) ** 2) * (p.o.p.h + 12), false]);
    const Bx = [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2 + 90, (y1 - y0) / 2 + 60].map(v => Math.round(v / 4) * 4), all = p => { gl.uniform3f(p.u('uO'), 0, 0, 0); if (p === prog) gl.uniform1f(p.u('uH'), 0); if (dyn.n) { gl.bindVertexArray(dyn.v); const [a, b] = own; if (p === shp) gl.drawArrays(gl.TRIANGLES, 0, b); else { gl.drawArrays(gl.TRIANGLES, 0, a); if (dyn.n > b) gl.drawArrays(gl.TRIANGLES, b, dyn.n - b); } } if (rich && scat.n) { gl.bindVertexArray(scat.v); gl.drawArrays(gl.TRIANGLES, 0, scat.n); } for (const [m, x, y, z, hd] of L_) { gl.uniform3f(p.u('uO'), x, y, z); if (p === prog) gl.uniform1f(p.u('uH'), hd ? 1 : 0); gl.bindVertexArray(m.v); gl.drawArrays(gl.TRIANGLES, 0, m.n); } };
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sfb); gl.viewport(0, 0, SHM, SHM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(shp.p); gl.uniform4f(shp.u('uB'), ...Bx); all(shp);
    gl.bindTexture(gl.TEXTURE_2D, shT); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, w, h); gl.clearColor(.051, .027, .031, rich ? 0 : 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const air = (SKY[B.cfg.biome] || SKY.city).map(rgb).map(c => rich && B.dark ? c.map((v, i) => v * lerp(1, [.24, .32, .55][i], B.dark)) : c); if (B.fp) { gl.disable(gl.DEPTH_TEST); gl.useProgram(sky.p); cam(sky); if (rich) more(sky, air[0]); gl.uniform2f(sky.u('uS'), w, h); gl.uniform3f(sky.u('uA'), ...air[0]); gl.uniform3f(sky.u('uH'), ...air[1]); gl.uniform1f(sky.u('uPx'), px); gl.uniform1f(sky.u('uT'), B.t); gl.bindVertexArray(quad.s); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); }
    for (const p of [grd, prog]) { gl.useProgram(p.p); cam(p); gl.uniform2f(p.u('uSz'), MAPW, MAPH); if (rich) more(p, air[0]); gl.uniform4f(p.u('uK'), ...air[1], B.fp ? .0008 : 0); gl.uniform4f(p.u('uB'), ...Bx); gl.uniform4fv(p.u('uL'), lp); gl.uniform3fv(p.u('uC'), lc); gl.uniform1i(p.u('uF'), 1); gl.uniform1i(p.u('uS'), 2); gl.uniform1i(p.u('uT'), 3); gl.uniform1f(p.u('uPx'), px); gl.activeTexture(gl.TEXTURE0); if (p === grd) { gl.uniform1i(p.u('uG'), 0); gl.bindTexture(gl.TEXTURE_2D, gT); gl.bindVertexArray(quad.g); gl.drawElements(gl.TRIANGLES, gridN, gl.UNSIGNED_INT, 0); } else { gl.uniform1i(p.u('uP'), 0); gl.bindTexture(gl.TEXTURE_2D, pal); all(p); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.useProgram(post.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, colT); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, depT); gl.uniform1i(post.u('uC'), 0); gl.uniform1i(post.u('uD'), 2); gl.uniform1f(post.u('uE'), W4[0]); gl.uniform4f(post.u('uW'), ...W4); gl.uniform1f(post.u('uPx'), px); if (rich) gl.uniform4f(post.u('uQ'), V3.calm ? 0 : clamp(B.shake / 14 + (B.me.jetT ? .7 : 0), 0, 1), 0, 0, 0); gl.bindVertexArray(quad.s); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (fn) { gl.useProgram(fxp.p); gl.bindBuffer(gl.ARRAY_BUFFER, fxv.b); gl.bufferData(gl.ARRAY_BUFFER, fx.subarray(0, fn * XF), gl.DYNAMIC_DRAW); cam(fxp); gl.uniform1i(fxp.u('uD'), 2); gl.uniform1f(fxp.u('uPx'), px); gl.uniform1f(fxp.u('uT'), B.t % 100); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(fxv.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, fn); gl.disable(gl.BLEND); }
    gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(null);
    V3.stat = { tris: (dyn.n + L_.reduce((a, l) => a + l[0].n, 0)) / 3 | 0, draws: L_.length + 1, fx: fn };
  }
  const propMesh = (k, v, br) => mesh(k + v + br, () => { G.dmg(br ? .5 : 0, v * 13 + 1); G.cut(br === 2 ? PROPS[k].h * .55 : 0); PROPS[k].draw(0, v); G.cut(0); });
  return { ok, render, fails, sized, hills, crater, at, FAR, size: (w, h, cw, ch) => { cv.width = w; cv.height = h; cv.style.width = cw; cv.style.height = ch; }, get cv() { return cv; }, stat: null };
})();

Object.assign(Battle.prototype, {
  // The camera of the 3D view: yaw turns it, pit is its height above the horizon. Only a way of looking: the rules never read it, and online each player has their own.
  yaw: 0, tail: false, pit: 52 * Math.PI / 180, spin: 0, nod: 0,
  // Height of the ground here; 0 in the flat view. The rules know no heights.
  land(x, y) { return this.v3 ? V3.at(this.hz || V3.hills(this), x, y) : 0; },
  // Explosions leave craters, remembered in case the 3D view is switched on later.
  dent(x, y, r) { if (r < 8) return; const L = this.dents ||= []; L.push([x, y, r]); if (L.length > 300) L.shift(); if (this.hz) V3.crater(this, x, y, r); },
  eye() { return this.v3 ? [Math.cos(this.yaw), Math.sin(this.yaw), Math.cos(this.pit), Math.sin(this.pit)] : [1, 0, 0, 1]; },
  // A direction on the screen (right, down) as a direction on the field.
  face(x, y) { if (!this.v3 || !this.yaw) return [x, y]; const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [x * c - y * s, x * s + y * c]; },
  turn(a, b) { if (!this.v3) return; if (this.fp) { this.yaw += a; this.pit = clamp(this.pit + b, -.55, .95); return; } this.free = this.t + 1.5; this.yaw += a; this.pit = clamp(this.pit + b, .56, 1.43); this.level = false; },
  // Z and C, the drag button and the D-pad turn smoothly; both keys together, a click or a tap set the view straight again.
  // One tap straightens the view, two quick ones follow your mech from close behind (chase), two more there climb into the cockpit. now is in milliseconds.
  tapCam(now) { if (!this.v3 || this.spec) return; const two = now - (this.tapT ?? -1e9) < 400; this.tapT = two ? -1e9 : now; if (two) this.wasTail ? this.setFirst(true) : this.setTail(true); else { this.wasTail = this.tail && !this.one; if (this.one) this.setFirst(false); else if (this.tail) this.setTail(false); this.level = true; } },
  setTail(on) { if (!this.v3 || this.spec || (on === !!this.tail && !this.one)) return; this.one = false; this.tail = on; this.wheel = 1; this.level = !on; this.free = 0; this.toast(on ? 'Following your mech' : 'View from above'); },
  // ----- first person -----
  // one: the player wants it; fp: it is on right now (3D view, own mech alive). The eye is at cam and eyeZ, mag magnifies, lock: the mouse is caught, so the crosshair stays in the middle.
  one: false, fp: false, eyeZ: 30, mag: 1, magT: 1, lock: false,
  setFirst(on) { if (!this.v3 || this.spec || on === this.one) return; this.one = on; this.tail = false; this.level = !on; this.toast(on ? 'First person' : 'View from above'); },
  // Focal length in canvas pixels, distance of the eye from the middle of the view, nearest and farthest distance drawn.
  lens() { if (this.fp) return [Math.max(this.lw, this.lh) * .6 * this.mag, 0, 2, 2800]; const D = this.lh * V3.FAR; return [D, D, D * .15, D * 7]; },
  // The first person camera: true while it is on. Mouse, stick, keys and a picked target turn it; the torso follows at its own speed.
  first(dt) {
    const m = this.me, on = !!(this.v3 && this.one && !this.spec && !m.dead); if (on !== this.fp) { this.fp = on; this.spin = this.nod = 0; this.mag = this.magT = this.wheel = 1; if (on) { this.yaw = m.aimA + Math.PI / 2; this.pit = .04; this.level = false; } else { this.pit = this.tail ? .6 : Battle.prototype.pit; this.level = !this.tail && !this.spec; } } if (!on) return false;
    const k = this.keys, J = this.pad, T = J || this.touch || this.held(), P = T && this.pickT, h = Math.min(dt, .1), r = T?.r && Math.hypot(T.r.dx, T.r.dy) > .15 ? T.r : null, q = 1 - Math.exp(-h * 12), M = this.mouse, edge = (v, d) => Math.sign(v) * Math.max(0, Math.min(1, Math.abs(v)) - d) / (1 - d), free = !T && !this.lock && !this.hover && M;
    this.spin += (((k.KeyC ? 1 : 0) - (k.KeyZ ? 1 : 0) + (J?.ox || 0)) * 1.9 - this.spin) * q; this.nod += (-((J?.oy || 0) + (k.CamU ? 1 : 0) - (k.CamD ? 1 : 0)) * 1.1 - this.nod) * q;
    const a = this.spin + (r ? r.dx * (.5 + .5 * Math.abs(r.dx)) * 2.6 : free ? edge(M.x / this.lw * 2 - 1, .3) * 2.4 : 0), b = this.nod + (r ? r.dy * Math.abs(r.dy) * 1.3 : free ? edge(M.y / this.lh * 2 - 1, .45) * 1.2 : 0); this.turn(a * h / this.mag, b * h / this.mag);
    if (P?.vis && !P.dead && !r) { const d = Math.hypot(P.x - m.x, P.y - m.y), f = 1 - Math.exp(-h * 7); this.turn(angDiff(Math.atan2(P.y - m.y, P.x - m.x) + Math.PI / 2, this.yaw) * f, (Math.atan2(this.eyeZ - this.land(P.x, P.y) - P.hgt * .5 / .72, Math.max(20, d)) - this.pit) * f); }
    this.cam.x = m.x; this.cam.y = m.y; this.vx = m.x - this.lw / 2; this.vy = m.y - this.lh / 2; const z = (m.hop || 0) + Math.max(8, (m.hgt / .72 - m.crouch) * .88 - (m.dep || 0) * 4) + this.land(m.x, m.y) - (m.ch.fly ? 0 : 6 * V3.at(this.hw, m.x, m.y)) + (this.ui.shake() && m.stride > .08 ? Math.abs(Math.sin(m.phase)) * 1.3 : 0); this.eyeZ += dt > .1 || Math.abs(z - this.eyeZ) > 40 ? z - this.eyeZ : (z - this.eyeZ) * q; return true;
  },
  // Where the crosshair is on the canvas, and the direction seen through it.
  cross() { return this.pad || this.touch || this.lock || this.held() ? [this.lw / 2, this.lh / 2] : [this.mouse.x, this.mouse.y]; },
  gaze(X, Y) { const [F] = this.lens(), [c, s, C, S] = this.eye(), a = (X - this.lw / 2) / F, b = (this.lh / 2 - Y) / F, f = C + b * S; return [a * c + f * s, a * s - f * c, b * C - S]; },
  // Aim in first person: an enemy at the crosshair, or the ground it lies on. Sticks are less exact and get more leeway.
  look1(foes) {
    const m = this.me, T = this.pad || this.touch || this.held(), [X, Y] = this.cross(), [F] = this.lens(), ease = T || this.aid?.aim ? F * .07 : 0; if (this.pickT && (this.pickT.dead || this.pickT.side === m.side || (!this.mechs.includes(this.pickT) && !this.pickT.buried))) this.pickT = null; let t = null, s = 1e9;
    for (const e of foes) { const [x, y, k] = this.scr(e.x, e.y), u = this.scr(e.x, e.y, e.hgt / .72)[1], d = Math.abs(X - x) * (T && e === this.pickT ? .5 : 1); if (d < (e.r + 5) * k + ease && Y > u - 10 - ease && Y < y + 10 + ease && d < s) { s = d; t = e; const o = T ? 0 : (X - x) / k, l = T ? Math.min(.6, Math.hypot(e.x - m.x, e.y - m.y) / 420) * .7 : 0, [c, n] = this.eye(); this.aim = { x: e.x + c * o + e.vx * l, y: e.y + n * o + e.vy * l }; } }
    if (!t) { const [x, y, z] = this.gaze(X, Y); let d = 30; while (d < 600 && this.eyeZ + z * d > this.land(m.x + x * d, m.y + y * d) + LIFT / .72) d += 6; this.aim = { x: m.x + x * d, y: m.y + y * d }; } return t;
  },
  // Points on the ground as an outline on the canvas; in first person what lies behind the eye is cut off.
  outline(P) {
    if (!this.fp) return P.map(p => this.scr(p[0], p[1], 0)); const [c, s, C, S] = this.eye(), [F] = this.lens(), Q = P.map(p => { const x = p[0] - this.cam.x, y = p[1] - this.cam.y, z = this.land(p[0], p[1]) - this.eyeZ, d = y * c - x * s; return [x * c + y * s, z * C - d * S, -d * C - z * S]; }), out = [], N = 5;
    Q.forEach((b, i) => { const a = Q[(i || Q.length) - 1]; if (a[2] < N !== b[2] < N) { const f = (N - a[2]) / (b[2] - a[2]); out.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f), N]); } if (b[2] >= N) out.push(b); }); return out.map(p => [this.lw / 2 + p[0] * F / p[2], this.lh / 2 - p[1] * F / p[2]]);
  },
  // Frame of the cockpit, on the display's canvas; xenoids look out between bone.
  cockpit(x, W, H) {
    const f = this.me.ch.flesh, K = [W, H, f, this.me.pal.a.slice(12, 15)].join(); if (this.pitK !== K) {
      this.pitK = K; const c = this.pitC = mkCanvas(W, H), g = c.getContext('2d'), w = Math.max(10, Math.min(W * .075, 34)), P = (s, L) => { g.fillStyle = s; g.beginPath(); L.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.fill(); }, [ink, dark, mid, lit] = f ? ['#120608', '#2c1216', '#4a2024', '#8a7a64'] : ['#0d0708', '#1c1618', '#322a2c', '#6e625c'];
      for (const s of [0, 1]) { g.save(); if (s) { g.translate(W, 0); g.scale(-1, 1); } P(ink, [[0, 0], [w * 1.9, 0], [w * .72 + 1, H * .55], [w * 1.25, H], [0, H]]); P(dark, [[0, 0], [w * 1.7, 0], [w * .6, H * .55], [w * 1.05, H], [0, H]]); P(mid, [[w * 1.45, 0], [w * 1.7, 0], [w * .6, H * .55], [w * .4, H * .55]]); P(lit, [[w * 1.7 - 1, 0], [w * 1.7, 0], [w * .6, H * .55], [w * .6 - 1, H * .55]]); g.fillStyle = lit; for (let i = 0; i < 5; i++) { const y = H * (.12 + i * .1) | 0, X = w * (1.25 - y / H * 1.75) | 0; if (f) P(lit, [[X + w * .25, y], [X + w * .95, y + 5], [X + w * .2, y + 7]]); else g.fillRect(X, y, 2, 2); } g.restore(); }
      P(ink, [[0, 0], [W, 0], [W, 6], [W * .62, 4], [W * .58, 9], [W * .42, 9], [W * .38, 4], [0, 6]]); P(dark, [[W * .39, 0], [W * .61, 0], [W * .575, 7], [W * .425, 7]]); P(ink, [[0, H], [0, H - 16], [W * .3, H - 12], [W * .38, H - 6], [W * .62, H - 6], [W * .7, H - 12], [W, H - 16], [W, H]]); P(dark, [[0, H], [0, H - 14], [W * .3, H - 10], [W * .38, H - 4], [W * .62, H - 4], [W * .7, H - 10], [W, H - 14], [W, H]]); if (!f) { g.fillStyle = `rgb(${this.me.pal.a.slice(12, 15).join()})`; g.fillRect(W * .43 | 0, 1, W * .14 | 0, 2); }
    }
    x.drawImage(this.pitC, 0, 0); if (this.touch && !this.pad) { const X = W / 2 | 0, Y = H * .8 | 0; x.fillStyle = '#0d0708aa'; x.fillRect(X - 19, Y - 7, 38, 15); x.fillStyle = '#a57c3a'; for (const [a, b, c, d] of [[-19, -7, 38, 1], [-19, 7, 38, 1], [-19, -7, 1, 15], [18, -7, 1, 15]]) x.fillRect(X + a, Y + b, c, d); text(x, this.me.ch.menu ? 'Fire, list' : 'Fire', X, Y - 2, '#e8c36a', .5); }
  },
  // The chasing camera swings round to where the mech aims, least when that is straight back at it, so walking backwards does not spin it. A picked target is kept ahead.
  trail(dt) {
    const m = this.me; if (!this.tail || this.spec || m.dead || this.t < (this.free || 0)) return; const d = angDiff(m.aimA + Math.PI / 2, this.yaw), z = this.touch || this.pad ? .08 : .22, over = Math.abs(d) - z; if (over > 0) this.yaw += m.tgt && m.tgt === this.pickT ? d * (1 - Math.exp(-dt * 3)) : Math.sin(d) * 1.5 * dt * Math.min(1, over * 3);
    this.pit += (.6 - this.pit) * (1 - Math.exp(-dt * 4));
  },
  orbit(dt) {
    if (!this.v3) return; this.trail(dt); const k = this.keys, J = this.pad, q = 1 - Math.exp(-dt * 12); if (k.KeyZ && k.KeyC) this.level = this.both = true; else if (!k.KeyZ && !k.KeyC) this.both = false; const a = this.both ? 0 : (k.KeyC ? 1 : 0) - (k.KeyZ ? 1 : 0) + (J?.ox || 0), b = (J?.oy || 0) + (k.CamU ? 1 : 0) - (k.CamD ? 1 : 0); this.spin += (a * 1.9 - this.spin) * q; this.nod += (b * 1.1 - this.nod) * q;
    if (a || b || Math.abs(this.spin) + Math.abs(this.nod) > .01) { const l = this.level; this.turn(this.spin * dt, this.nod * dt); this.level = l && !a && !b; } if (this.level) { const f = 1 - Math.exp(-dt * 9), g = Math.round(this.yaw / TAU) * TAU; this.yaw += (g - this.yaw) * f; this.pit += (Battle.prototype.pit - this.pit) * f; if (Math.abs(g - this.yaw) < .002) { this.yaw = 0; this.pit = Battle.prototype.pit; this.level = false; } }
  },
  // Where a point of the battlefield is on the game canvas, and its scale there. Heights are model heights, .72 of a pixel in the flat view.
  scr(x, y, z = 0) {
    if (!this.v3) return [x - this.vx, y - z * .72 - this.vy, 1]; z += this.land(x, y) - (this.fp ? this.eyeZ : 0); const [F, D, N] = this.lens(), [c, s, C, S] = this.eye(), X = x - this.vx - this.lw / 2, Y = y - this.vy - this.lh / 2, dx = X * c + Y * s, dy = Y * c - X * s, d = D - dy * C - z * S, k = F / Math.max(N, d); if (this.fp && d < 5) return [-9999, -9999, .01];
    return [this.lw / 2 + dx * k, this.lh / 2 - (z * C - dy * S) * k, k];
  },
  // The other way in the 3D view: the point at height z above the ground under a pixel.
  unscr(X, Y, z = 0) {
    // Down the line of sight from above the hills to the first ground it meets, then halving.
    const f = h => h - z - this.land(...this.sight(X, Y, h)); let a = z + 64, b = a; while (b > z - 28 && f(b) > 0) { a = b; b -= 4; } for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; } return this.sight(X, Y, b);
  },
  sight(X, Y, z) { const D = this.lh * V3.FAR, [c, s, C, S] = this.eye(), a = (X - this.lw / 2) / D, b = (this.lh / 2 - Y) / D, t = (z - D * S) / (b * C - S), dx = a * t, dy = D * C - (C + b * S) * t; return [this.vx + this.lw / 2 + dx * c - dy * s, this.vy + this.lh / 2 + dx * s + dy * c]; },
  mouse3(foes) {
    const { x: X, y: Y } = this.mouse, [ax, ay] = this.unscr(X, Y, LIFT / .72); this.aim = { x: ax, y: ay }; let tgt = null, s = 1e9; const as = this.aid?.aim ? 22 : 0;
    for (const e of foes) { const [x, y, k] = this.scr(e.x, e.y), t = this.scr(e.x, e.y, e.hgt / .72)[1]; if (Math.abs(X - x) < (e.r + 5 + as) * k && Y > t - 6 - as * k && Y < y + (e.r * .6 + as) * k && Math.abs(X - x) < s) { s = Math.abs(X - x); tgt = e; const [u, v] = this.face((X - x) / k, 0); this.aim = { x: e.x + u, y: e.y + v }; } } return tgt;
  },
  // Marks over the 3D picture: targets, warnings, health bars, tags. Shots and blasts are in V3 (effects).
  draw3(x) {
    const { lw, lh, me } = this, sh = this.ui.shake() ? this.shake * (this.fp ? .25 : 1) : 0, R = this.fp ? v => v : Math.round, ox = this.vx + R($rand(-sh, sh)), oy = this.vy + R($rand(-sh, sh)); this.ox = ox; this.oy = oy; V3.render(this, ox, oy);
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, lw, lh); if (me.tgt?.ch.unit) this.sprite(me.tgt); const H = (m, f) => this.scr(m.x, m.y, m.hgt * f / .72), seen = m => !m.dead && (m.vis || this.spec || !m.side), ink = (X, Y, w, h) => x.fillRect(X | 0, Y | 0, w, h);
    const ring = (X, Y, z, r, n, a0, c, s) => { x.fillStyle = c; for (let i = 0; i < n; i++) { const a = i / n * TAU + a0, p = this.scr(X + Math.cos(a) * r, Y + Math.sin(a) * r, z); ink(p[0], p[1], s, s); } };
    this.gadPaint(x, (X, Y, c, on) => { ring(X, Y, 1, 5, 8, 0, '#0d0708', 2); const p = this.scr(X, Y, 2); if (on) { x.fillStyle = c; ink(p[0] - 1, p[1] - 1, 3, 3); } }); for (const m of this.mechs) if (m.fake && !this.pic && seen(m) && !m.side) { const p = H(m, 1.35); text(x, 'Double', p[0] | 0, p[1] | 0, '#8fd8f0', .5); }
    x.imageSmoothingEnabled = false; if (!this.pic) for (const s of this.shots) if (s.lob && s.wait <= 0) { const f = s.d / s.lob; ring(s.tx, s.ty, 0, s.D.blast * (1.5 - f * .6), 12, f * 2, s.side ? '#ff5a3c' : '#f0c876', 2); }
    if (!me.dead && !this.pic) for (const w of me.w) if (w.d.kind === 'pulse' && (!w.d.siege || me.dep === 1) && w.cd <= 0 && me.str[w.comp] > 0) { x.globalAlpha = .55; ring(me.x, me.y, 0, w.d.rng, 48, 0, w.d.c, 2); x.globalAlpha = 1; }
    for (const m of this.mechs) if (m.ch.drone && seen(m)) { if (m.guard > this.t) ring(m.owner.x, m.owner.y, m.owner.hgt * .5, m.owner.r * 1.9, 40, this.t, '#8fd8f0', 2); }
    for (const m of this.mechs) {
      if (m.paint > this.t && !this.pic && seen(m)) { const p = H(m, 1); x.fillStyle = '#ffd060'; ink(p[0] - 1, p[1] - 20, 2, 6); ink(p[0] - 3, p[1] - 18, 6, 2); }
      if (m.link && !m.dead && (seen(m) || m.link.e.player)) { const a = H(m, .8), b = H(m.link.e, .5), n = Math.hypot(a[0] - b[0], a[1] - b[1]) / 7 | 0; x.fillStyle = m.side ? '#ff5a3c' : '#8fd05a'; for (let i = 0; i < n; i++) { const f = (i + this.t * 6 % 1) / n; ink(lerp(a[0], b[0], f), lerp(a[1], b[1], f) + Math.sin(i * .9 + this.t * 14) * 3, 2, 2); } }
      if ((m.jam > 0 || m.ctrl) && !this.pic && !m.dead && (seen(m) || m.player)) { const p = H(m, 1); text(x, m.ctrl ? 'Puppet ' + Math.ceil(m.ctrl.t) : 'Jammed ' + Math.ceil(m.jam), p[0] | 0, p[1] - 21 | 0, '#8fd05a', .5); }
    }
    for (const s of this.sky) if (s.t > 0) { const f = clamp(s.t / 1.3, 0, 1); ring(s.x, s.y, 0, (s.k === 'rock' ? 42 : 28) * (1 + f * .5), 16, s.t, s.k === 'bolt' ? '#c8e0ff' : '#ff9a40', 2); } this.fp ? this.weather(x, this.yaw * this.lens()[0] | 0, -this.pit * this.lens()[0] | 0) : this.weather(x, ox + this.yaw * lw, oy); this.bubbles(x); this.lamps(x); if (this.pic) return;
    for (const m of this.mechs) if (!m.player && !m.later && seen(m)) { const p = H(m, 1), X = p[0] | 0, Y = p[1] - 12 | 0, c = m.side ? '#e8391f' : '#58b6e8'; if (X < -20 || X > lw + 20 || Y < -20 || Y > lh + 20) continue; x.fillStyle = '#0d0708'; x.fillRect(X - 9, Y - 1, 19, 4); let a = 0, b = 0; for (const c of COMPS) { a += m.arn[c] + m.str[c]; b += m.arx[c] + m.stx[c]; } x.fillStyle = c; x.fillRect(X - 8, Y, Math.ceil(17 * a / b), 2); if (EYE && m.side) this.wedge(x, X, Y - (m.tag ? 7 : 0) - (m.down ? 6 : 0)); if (m.down) { x.fillStyle = '#f0a030'; x.fillRect(X - 1, Y - 6, 3, 3); } if (m.tag) text(x, m.tag, X, Y - (m.down ? 14 : 8), c, .5); }
  },
});
