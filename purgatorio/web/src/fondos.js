// Fondos: nubes de una foto real y escenarios armados con escaneos de roca, pasto y árboles (fondos/ORIGEN.md).
// Cada lámina va en un plano a su profundidad y da la vuelta cada 40 unidades. Un solo dibujo a pantalla completa las junta, de adelante hacia atrás.
import * as T from 'three';

const LISTA = FONDOS; // {lámina: huella} — lo pone build.mjs
const CALOR = /* glsl */`
vec3 brasa(float h){vec3 c=mix(vec3(.055,.018,.018),vec3(.50,.05,.02),smoothstep(.02,.34,h));c=mix(c,vec3(.97,.33,.04),smoothstep(.28,.60,h));return mix(c,vec3(1.,.86,.46),smoothstep(.60,.98,h));}
vec2 giro(vec2 u,float f){return u+vec2(.09,.035)*f;}
float calor(vec2 u,vec2 a,vec2 b){ // dos fases que se turnan: la lava corre sin que se note el corte
  float f=fract(t*.045),g=fract(f+.5); vec4 x=textureGrad(lava,giro(u,f),a,b),y=textureGrad(lava,giro(u+vec2(.37,.61),g),a,b); vec4 m=mix(x,y,abs(1.-2.*f));
  float viva=smoothstep(.60,.78,textureLod(lava,u*.37+vec2(t*.002,.3),1.).b); return mix(m.g,m.r*.92,viva);
}`;
const VERT = 'varying vec2 p; void main(){vec4 w=modelMatrix*vec4(position,1.); p=w.xy; gl_Position=projectionMatrix*viewMatrix*w; gl_Position.z=gl_Position.w;}'; // siempre al fondo de todo
const FONDO = /* glsl */`
varying vec2 p; uniform float t,ve,cx; uniform vec4 la,lb; // ve: cuánto se ven las láminas; la y lb: nivel de detalle de cada una (lb.z: lo que mide un píxel)
uniform sampler2D banco,nubes,sierra,monte,suelo,hondo,cueva,cuerno,lava;
vec4 acu=vec4(0.);
${CALOR}
vec2 en(float Z){return cameraPosition.xy+(p-cameraPosition.xy)*(cameraPosition.z-Z)/(cameraPosition.z+10.);}
void sobre(vec4 c){acu+=c*ve*(1.-acu.a);}
vec4 lam(sampler2D s,vec2 q,float y1,float y0,float l){float v=(y1-q.y)/(y1-y0);return v<0.||v>1.?vec4(0.):textureLod(s,vec2(q.x*.025+.5,v),l);}
float ru(vec2 u){return textureLod(lava,u,2.).b;}
vec3 dia(){
  vec2 q=en(-30.); float y=q.y;
  vec3 c=mix(vec3(.985,.87,.72),vec3(.76,.87,.95),smoothstep(-3.,6.,y)); c=mix(c,vec3(.42,.68,.91),smoothstep(4.,17.,y)); c=mix(c,vec3(.17,.43,.78),smoothstep(14.,38.,y));
  vec2 s=vec2(cameraPosition.x-5.,34.),r=q-s; float d=length(r); c=mix(c,vec3(1.,.975,.89),exp(-d*d*.0065)*.9);
  vec2 k=en(-6.); float al=smoothstep(5.,12.,cameraPosition.y)*smoothstep(48.,30.,cameraPosition.z);
  if(al>0.){float n=ru(vec2(k.x*.03+t*.002,k.y*.05+.3)),f=smoothstep(5.6+n*2.2,3.4,k.y)*al*.96; sobre(vec4(mix(vec3(.90,.93,.98),vec3(1.,.985,.94),n),1.)*f);} // desde el cielo, un piso de bruma tapa el mundo
  sobre(lam(banco,vec2(k.x+t*.045,k.y),12.2,2.6,la.y));
  if(acu.a<.99){k=en(-9.); sobre(lam(nubes,vec2(k.x+t*.03,k.y),28.,11.2,la.z));}
  if(acu.a<.99){k=en(-12.)-vec2(4.2+40.*floor(cameraPosition.x*.025+.5),0.); if(abs(k.x)<6.&&k.y>-3.6&&k.y<6.9)sobre(textureLod(monte,vec2(k.x/12.+.5,(6.9-k.y)/10.5),lb.x));}
  if(acu.a<.99){k=en(-20.); sobre(lam(banco,vec2((k.x+t*.02)*1.45+13.,(k.y-1.4)*1.45+2.6),12.2,2.6,la.y));}
  if(acu.a<.99){k=en(-22.); float b=smoothstep(-2.2,-4.,k.y); if(b>0.)sobre(vec4(mix(vec3(.70,.78,.80),vec3(.90,.92,.92),ru(vec2(k.x*.017+t*.002,k.y*.04+.7))),1.)*b); sobre(lam(sierra,k,5.2,-4.2,la.w));} // al pie, la bruma del valle
  c=acu.rgb+c*(1.-acu.a);
  float a=atan(r.x,-r.y),h=textureLod(lava,vec2(a*.31831,.2+t*.0025),4.).b*textureLod(lava,vec2(a*.79577+.4,.63-t*.0035),4.).b; // haces de luz entre las nubes: dan la vuelta completa sin corte
  return c+vec3(1.,.95,.80)*smoothstep(.17,.42,h)*smoothstep(38.,8.,d)*.34*smoothstep(-1.,9.,y)*(1.-c);
}
vec3 noche(float Zl,vec2 L){
  vec2 q=en(-16.); float y=q.y; vec3 c=mix(vec3(.93,.30,.06),vec3(.17,.02,.016),smoothstep(-21.,-9.,y)); vec3 lago=vec3(0.); float ll=0.;
  if(Zl>-16.){float e=(cameraPosition.z-Zl)*lb.z; vec2 u=L*.085; float h=calor(u,vec2(e*.085,0.),vec2(0.,e*(cameraPosition.z-Zl)/max(1.,cameraPosition.y+21.)*.085)); lago=mix(brasa(mix(.5,h*1.06+.05,ve))+vec3(.09,.022,.008),vec3(.98,.42,.10),smoothstep(-1.,-15.,Zl)*.96); ll=1.;}
  if(ll>0.){float o=Zl+7.+max(-.2,(ru(vec2(L.x*.047,Zl*.06+.2))-.42)*6.); lago+=vec3(.30,.13,.03)*exp(-abs(o)*1.1); if(o>0.)return acu.rgb+lago*(1.-acu.a);} // orilla irregular y encendida contra las rocas de adelante
  vec2 k=en(-7.); sobre(lam(cueva,k,-5.,-24.,lb.y)); if(acu.a>.99)return acu.rgb;
  if(ll>0.)return acu.rgb+lago*(1.-acu.a);
  float n=ru(vec2(q.x*.021+t*.004,y*.030-t*.012)); q.x+=(ru(vec2(q.x*.05,y*.05-t*.05))-.5)*.22;
  vec3 f=lam(hondo,q,-5.,-24.,lb.y).rgb*smoothstep(-5.,-7.5,y); c=mix(c,f,ve);
  // Cascadas de lava
  vec3 cae[4]=vec3[4](vec3(-5.2,-10.2,.52),vec3(6.,-11.5,.42),vec3(17.8,-10.5,.78),vec3(-14.6,-11.,.47));
  for(int i=0;i<4;i++){vec3 k=cae[i]; float x=mod(q.x-k.x+20.,40.)-20.; if(abs(x)<k.z*5.&&y<k.y+.6){
    float b=k.z*(.72+.5*ru(vec2(y*.07+float(i)*.3,.4+t*.01)))*(1.+.35*smoothstep(-17.,-21.,y)),m=1.-smoothstep(.55,1.,abs(x)/b); vec2 u=vec2(x*.16+float(i)*.27,y*.035+t*.085); float h=textureLod(lava,u,1.).r*.75+textureLod(lava,u*vec2(1.9,1.4)+vec2(.3,t*.04),1.).r*.45;
    m*=smoothstep(k.y+.5,k.y-.3,y); c=mix(c,brasa(.34+h*.72),m*ve); c+=vec3(.42,.12,.02)*exp(-x*x/(k.z*k.z*3.))*(1.-m)*.75*smoothstep(k.y+.5,k.y-1.5,y);}}
  c=mix(c,vec3(.90,.25,.05),(.06+.30*smoothstep(.35,.75,n))*smoothstep(-8.,-20.,y)); c=mix(c*(1.+.05*sin(t*4.7)*sin(t*2.9+1.)),vec3(.98,.42,.10),smoothstep(-17.6,-20.9,y)*.96);
  return acu.rgb+c*(1.-acu.a);
}
void main(){
  vec2 d=p-cameraPosition.xy,L=vec2(0.); float Zl=-99.; if(d.y<0.&&cameraPosition.y>-21.){float k=(-21.-cameraPosition.y)/d.y; Zl=cameraPosition.z-k*(cameraPosition.z+10.); L=vec2(cameraPosition.x+d.x*k,Zl);} // dónde toca esta mirada el lago
  if(Zl<-2.2){vec2 q=en(-2.2)-vec2(cx,-13.); float x=abs(q.x); if(x<7.2&&q.y<7.6&&q.y>-8.2)sobre(textureLod(cuerno,vec2(x/7.2,(7.6-q.y)/15.8),lb.w));}
  vec2 s=en(-3.5); if(acu.a<.99&&Zl<-3.5)sobre(lam(suelo,s,1.,-11.6,la.x));
  vec3 c=acu.a>.99?acu.rgb:s.y>-6.5?dia():noche(Zl,L);
  gl_FragColor=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.);
}`;
/** Lava suelta, para los calabozos del tablero. */
export const LAVA = `varying vec2 p; uniform float t,ve; uniform sampler2D lava; ${CALOR} void main(){vec2 u=p*.075; float h=calor(u,dFdx(u),dFdy(u)); gl_FragColor=vec4(mix(brasa(.4),brasa(h*1.06+.05),ve),1.);}`;
export const lavas = { lava: { value: null }, ve: { value: 0 } };

const PLANO = { suelo: ['la', 'x', -3.5], banco: ['la', 'y', -6], nubes: ['la', 'z', -9], sierra: ['la', 'w', -22], monte: ['lb', 'x', -12, 12], cueva: ['lb', 'y', -7], cuerno: ['lb', 'w', -2.2, 7.2] };
const TELA = ['madera', 'roca', 'copo']; // fotos para objetos: van derechas, en color y sin multiplicar
const BITMAP = self.createImageBitmap && !/^((?!chrome|android).)*safari/i.test(navigator.userAgent); // en iPhone todavía confunde la transparencia
const baja = async (u, k = 3) => { try { const r = await fetch(u); if (!r.ok) throw Error(u); return await r.blob(); } catch (x) { if (!k) throw x; await new Promise(s => setTimeout(s, 900)); return baja(u, k - 1); } }; // si la red falla, insiste
async function abre(nombre, chico) {
  const o = TELA.includes(nombre) ? { premultiplyAlpha: 'none' } : {}, b = await baja(`fondos/${nombre}.webp?${LISTA[nombre]}`);
  if (BITMAP) try { let m = await createImageBitmap(b, o); if (chico) { const w = m.width >> 1, h = m.height >> 1; m.close(); m = await createImageBitmap(b, { ...o, resizeWidth: w, resizeHeight: h, resizeQuality: 'medium' }); } return m; } catch { /* de la otra forma */ }
  const m = new Image(); m.src = URL.createObjectURL(b); try { await m.decode(); } finally { URL.revokeObjectURL(m.src); } return m;
}

export class Fondos {
  constructor(r) {
    const u = this.u = { t: { value: 0 }, ve: lavas.ve, cx: { value: 0 }, la: { value: new T.Vector4() }, lb: { value: new T.Vector4() }, lava: lavas.lava }, f = this.fotos = {}; this.r = r;
    for (const n in LISTA) { const x = f[n] = new T.Texture(), tela = TELA.includes(n); x.flipY = false; x.wrapS = T.RepeatWrapping; if (tela || n === 'lava') { x.wrapT = T.RepeatWrapping; x.anisotropy = 4; } if (tela) { x.colorSpace = T.SRGBColorSpace; x.repeat.y = -1; x.offset.y = 1; x.fija = true; } else { x.premultiplyAlpha = true; (u[n] ||= {}).value = x; } }
    // Se pinta después de lo sólido, así no se calcula lo que tapan las cartas y el tablero
    this.malla = new T.Mesh(new T.PlaneGeometry(500, 190), new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FONDO, uniforms: u, depthWrite: false })); this.malla.position.z = -10; this.malla.renderOrder = 5; this.malla.frustumCulled = false;
    // Las fotos se sueltan de la memoria al pasarlas a la gráfica; si el sistema vacía la gráfica, se vuelven a bajar
    r.domElement.addEventListener('webglcontextlost', () => { this.sube = false; u.ve.value = 0; for (const x of Object.values(f)) { x.image = null; x.version = 0; } }); r.domElement.addEventListener('webglcontextrestored', () => { this.listo = this.carga(); });
    this.listo = this.carga();
  }
  async carga() {
    try {
      const chico = this.r.capabilities.maxTextureSize < 4096 || navigator.deviceMemory <= 2, l = await Promise.all(Object.keys(LISTA).map(async n => [n, await abre(n, chico)]));
      for (const [n, m] of l) { const x = this.fotos[n]; x.image = m; x.needsUpdate = true; x.densidad = m.width / (PLANO[n]?.[3] || 40); this.r.initTexture(x); m.close?.(); await new Promise(requestAnimationFrame); } // una por cuadro, para no trabar el arranque
      this.sube = true;
    } catch (x) { console.warn('fondos', x); } // sin láminas quedan los degradados
  }
  /** Sin aparecer poco a poco, si ya se bajaron. */
  muestra() { if (this.sube) this.u.ve.value = 1; }
  /** Pone la foto de un material en cuanto esté; mientras, queda su color liso. */
  viste(m, n, color = '#fff') { this.listo.then(() => { if (!this.sube) return; m.map = this.fotos[n]; m.color.set(color); m.visible = m.needsUpdate = true; }); return m; }
  /** v: vista de la cámara; alto: altura del dibujo en píxeles; tan: tangente de medio campo de visión. */
  paso(dt, t, v, alto, tan, cx) {
    const u = this.u, k = 2 * tan / alto; u.t.value = t; u.cx.value = cx; this.malla.position.x = v.x; u.lb.value.z = k; if (this.sube && u.ve.value < 1) u.ve.value = Math.min(1, u.ve.value + dt * 1.8);
    for (const n in PLANO) { const [g, c, z] = PLANO[n]; u[g].value[c] = Math.max(0, Math.log2(k * (v.z - z) * (this.fotos[n].densidad || 50)) - .35); } // qué tan chica se ve cada lámina: con eso se elige su nivel de detalle
  }
}
