import * as T from "../ui/vendor/three.module.min.js";
import { places, riverY, terrainAt } from "../content/seven-days.mjs";

export const sx = .01, sy = .025;
export const worldX = x => (x-800)*sx;
export const worldZ = y => (y-400)*sx;
const ground = (x,y)=>terrainAt(x,y)*sy;

function forest(){
  const treeData=[];
  for(let i=0;i<600;i++){
    const x=((i*161.803)%1590)+5,y=((i*97.73)%790)+5;
    if(Math.abs(y-riverY(x))<130||terrainAt(x,y)<13)continue;
    treeData.push([x,y,.11+(i%7)*.014]);
  }
  return treeData;
}
function houseOrigin(i){return [1110+i%6*29,468+Math.floor(i/6)*31];}

function bakeOcclusion(columns,rows){
  const shade=new Float32Array((columns+1)*(rows+1)).fill(1);
  const occluders=[...forest().map(([x,y,a])=>[x,y,a*155]),
    ...Array.from({length:12},(_,i)=>[...houseOrigin(i),22])];
  for(const [x,y,radius] of occluders){
    const fromX=Math.max(0,Math.floor((x-radius)/10)),toX=Math.min(columns,Math.ceil((x+radius)/10));
    const fromY=Math.max(0,Math.floor((y-radius)/10)),toY=Math.min(rows,Math.ceil((y+radius)/10));
    for(let j=fromY;j<=toY;j++)for(let i=fromX;i<=toX;i++){
      const d=Math.hypot(i*10-x,j*10-y)/radius;
      if(d<1)shade[j*(columns+1)+i]*=1-.33*(1-d)*(1-d);
    }
  }
  return shade;
}

export function terrainGeometry(){
  const columns=160, rows=80, size=(columns+1)*(rows+1);
  const position=new Float32Array(size*3), colors=position.slice(), indices=[];
  const rgb=new T.Color(), occlusion=bakeOcclusion(columns,rows);
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const x=i*10,y=j*10,k=j*(columns+1)+i,z=terrainAt(x,y);
    position.set([worldX(x),z*sy,worldZ(y)],3*k);
    const slope=Math.hypot(terrainAt(x+2,y)-terrainAt(x-2,y),terrainAt(x,y+2)-terrainAt(x,y-2))/4;
    const field=(x>420&&x<765&&y>500&&y<630)||(x>1030&&x<1390&&y<340&&y>215);
    const bank=Math.abs(y-riverY(x));
    const millrace=x>560&&x<820&&Math.abs(y-riverY(x)-62)<12;
    rgb.set(millrace?0x9a8b72:field?(Math.floor(y/10)%2?0xa9a257:0x87964e):bank<11?0x9d8b72:bank<19?0xbba675:slope>.32?0xa29482:z>28?0x617b53:0x8ca463);
    rgb.multiplyScalar(occlusion[k]*(.91+.095*Math.sin(x*.024+y*.021)**2));
    colors.set([rgb.r,rgb.g,rgb.b],3*k);
    if(i<columns&&j<rows)indices.push(k,k+columns+1,k+1,k+1,k+columns+1,k+columns+2);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.BufferAttribute(position,3));
  geo.setAttribute("color",new T.BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

const solid=(color)=>new T.MeshStandardMaterial({color,roughness:.92});
function box(scene,color,x,y,z,w,h,d){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),solid(color));
  mesh.position.set(x,y,z);scene.add(mesh);return mesh;
}

export function buildLandmarks(scene) {
  const treeData=forest();
  const trees=new T.InstancedMesh(new T.ConeGeometry(1,2.4,6),solid(0x405e4a),treeData.length);
  const dummy=new T.Object3D();
  treeData.forEach(([x,y,a],i)=>{
    dummy.position.set(worldX(x),ground(x,y)+a,worldZ(y));dummy.scale.set(a,a,a);dummy.rotation.y=i%6;
    dummy.updateMatrix();trees.setMatrixAt(i,dummy.matrix);
  });scene.add(trees);
  const houses=new T.InstancedMesh(new T.BoxGeometry(.23,.18,.18),solid(0xffddb4),12);
  const roofs=new T.InstancedMesh(new T.ConeGeometry(.175,.145,4),solid(0xa34f44),12);
  for(let i=0;i<12;i++){
    const [x,y]=houseOrigin(i),z=ground(x,y);
    dummy.scale.setScalar(1);dummy.rotation.y=0;dummy.position.set(worldX(x),z+.083,worldZ(y));dummy.updateMatrix();houses.setMatrixAt(i,dummy.matrix);
    dummy.rotation.y=Math.PI/4;dummy.position.y=z+.205;dummy.updateMatrix();roofs.setMatrixAt(i,dummy.matrix);
  }
  scene.add(houses,roofs);
  const [mx,my]=places.mill;
  box(scene,0xefc899,worldX(mx),ground(mx,my)+.14,worldZ(my),.36,.28,.25);
  box(scene,0x985140,worldX(mx),ground(mx,my)+.30,worldZ(my),.39,.075,.29);
  const wheel=new T.Group();
  wheel.position.set(worldX(mx)+.16,ground(mx,my)+.095,worldZ(my)-.13);
  const rim=new T.Mesh(new T.TorusGeometry(.11,.016,8,18),solid(0x5d392b));wheel.add(rim);
  for(let i=0;i<8;i++){const spoke=box(wheel,0x9e6d44,0,0,0,.017,.19,.018);spoke.rotation.z=i*Math.PI/4;}
  scene.add(wheel);
  const bx=places.bridge[0],by=riverY(bx);
  box(scene,0xc0ad89,worldX(bx),.25,worldZ(by),.11,.04,.57);
  for(const a of [-1,1]) box(scene,0x826b55,worldX(bx)+a*.055,.28,worldZ(by),.018,.04,.57);
  const roadCurve=new T.CatmullRomCurve3([[0,430],[365,riverY(365)+24],[700,460],[1170,500],[1590,480]].map(([x,y])=>new T.Vector3(worldX(x),ground(x,y)+.012,worldZ(y))));
  scene.add(new T.Mesh(new T.TubeGeometry(roadCurve,140,.035,5,false),solid(0xcbb88c)));
  const [gx,gy]=places.gate;
  const gate=box(scene,0xb4703e,worldX(gx),ground(gx,gy)+.10,worldZ(gy),.035,.13,.24);
  for(const side of [-1,1]) box(scene,0x8f8475,worldX(gx),ground(gx,gy)+.12,worldZ(gy)+side*.13,.09,.24,.055);
  return {wheel,gate,gateBase:gate.position.y};
}
