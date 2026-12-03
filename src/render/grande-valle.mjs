import * as T from "../ui/vendor/three.module.min.js";
import { gauges, places, terrainAt } from "../content/seven-days.mjs";
import { buildLandmarks, terrainGeometry, worldX, worldZ, sy } from "./valley-landscape.mjs";
import { makeWater } from "./valley-water.mjs";

export function createGrandeValle(canvas, labels, onPlace){
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:true});
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.04,90);
  scene.add(new T.HemisphereLight(0xfff0d7,0x767f67,2.0));
  const sun=new T.DirectionalLight(0xffdfae,2.35);sun.position.set(-6,13,6);scene.add(sun);
  const ground=new T.Mesh(terrainGeometry(),new T.MeshStandardMaterial({vertexColors:true,roughness:1}));
  scene.add(ground);
  const base=new T.Mesh(new T.BoxGeometry(16.1,.38,8.1),new T.MeshStandardMaterial({color:0x857654}));
  base.position.y=-.20; scene.add(base);
  const objects=buildLandmarks(scene),water=makeWater();scene.add(water.mesh);
  const markers=[];
  const material=[0x72eee0,0xffdb77,0xea9ffc].map(color=>new T.MeshBasicMaterial({color}));
  for(let i=0;i<3;i++){
    const pole=new T.Mesh(new T.CylinderGeometry(.027,.032,.48,8),material[i]);pole.visible=false;scene.add(pole);markers.push(pole);
  }
  const [vx,vy]=gauges.village, floor=terrainAt(vx,vy)*sy;
  const gauge=new T.Mesh(new T.BoxGeometry(.044,.54,.044),new T.MeshStandardMaterial({color:0xf9e6bd}));
  gauge.position.set(worldX(vx),floor+.265,worldZ(vy));scene.add(gauge);
  for(const [h,color] of [[2.4,0xffda49],[2.85,0xf14f45]]){
    const mark=new T.Mesh(new T.BoxGeometry(.095,.023,.08),new T.MeshBasicMaterial({color}));
    mark.position.set(worldX(vx),floor+h*sy,worldZ(vy));scene.add(mark);
  }
  const basinFloor=terrainAt(...gauges.basin)*sy;
  const basinGauge=gauge.clone();
  basinGauge.position.set(worldX(950),basinFloor+.265,worldZ(250));scene.add(basinGauge);
  const brim=new T.Mesh(new T.BoxGeometry(.13,.027,.09),new T.MeshBasicMaterial({color:0xf14f45}));
  brim.position.set(worldX(950),basinFloor+2.85*sy,worldZ(250));scene.add(brim);
  const plane=new T.Mesh(new T.PlaneGeometry(1.95,1.35),new T.MeshBasicMaterial({color:0xa9f1fb,transparent:true,opacity:.57,side:T.DoubleSide,depthWrite:false,depthTest:false}));
  plane.rotation.x=-Math.PI/2;plane.visible=false;plane.renderOrder=4;scene.add(plane);
  const matrix=new T.Vector3(),target=new T.Vector3(),desired=new T.Vector3(),ray=new T.Raycaster(),pointer=new T.Vector2();
  const anchors=Object.entries(places).map(([name,[x,y]])=>[labels.querySelector(`[data-place="${name}"]`),worldX(x),terrainAt(x,y)*sy+.37,worldZ(y)]);
  const look=matchMedia("(prefers-reduced-motion: reduce)");
  const gl=renderer.getContext(), rendererInfo=gl.getExtension("WEBGL_debug_renderer_info");
  const software=rendererInfo && /swiftshader|software|llvmpipe/i.test(gl.getParameter(rendererInfo.UNMASKED_RENDERER_WEBGL));
  let ratio=Math.min(software ? .76 : 1,devicePixelRatio), azimuth=-.17,pitch=innerWidth<600?1.32:.93;
  let radius=22,wantedRadius=22,request,last=0,frames=0,total=0,worst=0,fps=0,maxMs=0,flow=0,gateProgress=0,drag=null,width=1,height=1,dirty=true;
  function size(){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);camera.aspect=w/h;
    width=w;height=h;dirty=true;camera.updateProjectionMatrix();
  }
  const observer=new ResizeObserver(size);observer.observe(canvas);size();
  function draw(now){
    const elapsed=last?now-last:16;last=now;
    if(elapsed<500){frames++;total+=elapsed;worst=Math.max(worst,elapsed);}
    if(frames>=60){fps=60000/total;maxMs=worst;if(fps<48&&ratio>.55){ratio=Math.max(.55,ratio*.84);size();}frames=total=worst=0;}
    if(dirty||target.distanceToSquared(desired)>.00001||Math.abs(wantedRadius-radius)>.003){
      target.lerp(desired,look.matches?1:.085);
      radius+=(wantedRadius-radius)*(look.matches?1:.085);
      camera.position.set(target.x+Math.sin(azimuth)*radius*Math.cos(pitch),target.y+radius*Math.sin(pitch),target.z+Math.cos(azimuth)*radius*Math.cos(pitch));
      camera.lookAt(target);camera.updateMatrixWorld();
      for(const entry of anchors){
        const label=entry[0]; if(!label||label.hidden)continue;
        matrix.set(entry[1],entry[2],entry[3]).project(camera);
        label.style.transform=`translate3d(${(matrix.x+1)*width/2}px,${(1-matrix.y)*height/2}px,0) translate(-50%,-100%)`;
      }
      dirty=false;
    }
    objects.wheel.rotation.z-=look.matches?0:Math.min(50,elapsed)*flow*.00045;
    objects.gate.position.y=objects.gateBase-.11*gateProgress;
    water.animate(now,!look.matches);renderer.render(scene,camera);
    request=requestAnimationFrame(draw);
  }
  canvas.addEventListener("pointerdown",e=>{drag={x:e.clientX,y:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener("pointermove",e=>{
    if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved && Math.hypot(dx,dy)<5)return;
    drag.moved=true;dirty=true;azimuth-=dx*.006;pitch=Math.max(.62,Math.min(1.51,pitch+dy*.004));drag.x=e.clientX;drag.y=e.clientY;
  });
  canvas.addEventListener("pointerup",e=>{
    if(drag&&!drag.moved){const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.x)/rect.width*2-1,1-(e.clientY-rect.y)/rect.height*2);ray.setFromCamera(pointer,camera);const hit=ray.intersectObject(ground)[0];if(hit)onPlace(800+hit.point.x*100,400+hit.point.z*100);}
    drag=null;
  });
  canvas.addEventListener("pointercancel",()=>{drag=null;});
  request=requestAnimationFrame(draw);
  return {sample(frame){
      water.sample(frame);flow=frame.current.bridge;gateProgress=frame.closeAt==null?0:Math.min(1,(frame.current.t-frame.closeAt)/1200);
      for(let i=0;i<3;i++){
        const point=frame.stakes[i],pole=markers[i],label=labels.querySelector(`[data-stake="${i}"]`);
        pole.visible=Boolean(point);label.hidden=!point;
        if(!point)continue;
        const [x,y]=point;pole.position.set(worldX(x),terrainAt(x,y)*sy+.17,worldZ(y));
        const tag=anchors.find(a=>a[0]===label);
        const entry=[label,pole.position.x,pole.position.y+.26,pole.position.z];
        if(tag){tag[1]=entry[1];tag[2]=entry[2];tag[3]=entry[3];}else{anchors.push(entry);dirty=true;}
        label.textContent=`Asta ${i+1} · ${(frame.current.stakes[i]??0).toFixed(2).replace(".",",")} m`;
      }
    },
    go(name){const at=places[name];if(at){desired.set(worldX(at[0]),.16,worldZ(at[1]));wantedRadius=9;}else{desired.set(0,0,0);wantedRadius=camera.aspect<1.25?25:22;}},
    project(height){plane.visible=height!=null;if(plane.visible)plane.position.set(worldX(950),(terrainAt(950,250)+height)*sy,worldZ(250));},
    stats:()=>({fps,maxMs}),
    destroy(){observer.disconnect();cancelAnimationFrame(request);scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});renderer.dispose();}
  };
}
