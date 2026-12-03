import * as T from "../ui/vendor/three.module.min.js";
import { worldX, worldZ, sy } from "./valley-landscape.mjs";
const vertex=`
attribute float floorM;
attribute float oldDepth;
attribute float nextDepth;
attribute vec2 flow;
uniform float blend;
varying float h;
varying vec2 world;
varying vec2 uvFlow;
void main(){
 h=mix(oldDepth,nextDepth,blend);
 world=position.xz;
 uvFlow=flow;
 vec3 p=vec3(position.x,(floorM+h)*0.025+0.002,position.z);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const fragment=`
uniform float clock;
varying float h;
varying vec2 world;
varying vec2 uvFlow;
void main(){
 if(h<0.02) discard;
 float speed=length(uvFlow);
 vec2 p=world-uvFlow*clock*.011;
 float rip=pow(.5+.5*sin(p.x*48.+sin(p.y*34.))*sin(p.y*63.),5.);
 float edge=1.-smoothstep(.03,.24,h);
 vec3 c=mix(vec3(.24,.63,.54),vec3(.035,.31,.38),min(1.,h/3.3));
 c+=vec3(.23,.31,.28)*rip+vec3(.47,.52,.45)*(edge*.6+smoothstep(.9,2.3,speed)*rip*.35);
 gl_FragColor=vec4(c,mix(.50,.93,min(1.,h/1.6)));
 #include <colorspace_fragment>
}`;
export function makeWater(){
  const cols=160,rows=80,size=cols*rows;
  const geometry=new T.BufferGeometry(), positions=new Float32Array(size*3), indices=new Uint16Array((cols-1)*(rows-1)*6);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const k=j*cols+i;
    positions[k*3]=worldX(i*10+5);positions[k*3+2]=worldZ(j*10+5);
  }
  geometry.setAttribute("position",new T.BufferAttribute(positions,3));
  for(const name of ["floorM","oldDepth","nextDepth"])geometry.setAttribute(name,new T.BufferAttribute(new Float32Array(size),1));
  geometry.setAttribute("flow",new T.BufferAttribute(new Float32Array(size*2),2));geometry.setIndex(new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage));geometry.setDrawRange(0,0);
  const uniforms={blend:{value:1},clock:{value:0}};
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,transparent:true,side:T.DoubleSide}));
  mesh.frustumCulled=false;
  let changed=0,initialized=false;
  return {mesh, sample({bed,depth,momentumX,momentumY}){
    const attrs=geometry.attributes;
    if(!initialized){attrs.floorM.array.set(bed);attrs.floorM.needsUpdate=true;}
    for(let i=0;i<size;i++){
      const before=attrs.oldDepth.array[i],after=attrs.nextDepth.array[i];
      attrs.oldDepth.array[i]=initialized?before+(after-before)*uniforms.blend.value:depth[i];
      attrs.nextDepth.array[i]=depth[i];
      attrs.flow.array[2*i]=depth[i]>.02?momentumX[i]/depth[i]:0;
      attrs.flow.array[2*i+1]=depth[i]>.02?momentumY[i]/depth[i]:0;
    }
    let index=0;
    for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
      const k=j*cols+i;
      const a=k,b=k+cols,c=k+1,d=b+1;
      const h=attrs.oldDepth.array;
      if(Math.max(depth[a],depth[b],depth[c],depth[d],h[a],h[b],h[c],h[d])<.02)continue;
      indices[index++]=a;indices[index++]=b;indices[index++]=c;
      indices[index++]=c;indices[index++]=b;indices[index++]=d;
    }
    geometry.index.needsUpdate=true;geometry.setDrawRange(0,index);
    initialized=true;changed=performance.now();
    attrs.oldDepth.needsUpdate=attrs.nextDepth.needsUpdate=attrs.flow.needsUpdate=true;
  }, animate(now,smooth){
    uniforms.blend.value=smooth?Math.min(1,(now-changed)/300):1;uniforms.clock.value=smooth?now*.001:0;
  }};
}
export const verticalScale=sy;
