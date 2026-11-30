import * as T from "three";

// Geometry stays in world space; palette updates only touch shared materials.
export function createEnvironment(id: string, compact: boolean) {
  const group = new T.Group();
  const lines = new T.LineBasicMaterial({transparent:true, depthWrite:false});
  const glass = new T.MeshPhongMaterial({transparent:true, depthWrite:false, shininess:100, side:T.DoubleSide});
  const glow = new T.PointsMaterial({transparent:true, depthWrite:false, size:.075});
  const lamp = new T.PointLight(0xffffff, 80);
  lamp.position.set(2,5,4);
  group.add(lamp, new T.AmbientLight(0xffffff,1.6));
  const shapes: T.Object3D[] = [];
  const signals: Array<{dot:T.Mesh, path:T.Vector3[]}> = [];
  const positions: T.Vector3[] = [];
  const segment = (path:T.Vector3[]) => group.add(new T.Line(new T.BufferGeometry().setFromPoints(path), lines));
  const vector = (x:number,y:number,z:number) => new T.Vector3(x,y,z);
  const place = (geometry:T.BufferGeometry, p:T.Vector3) => {
    const shape = new T.Mesh(geometry,glass);
    shape.add(new T.LineSegments(new T.EdgesGeometry(geometry),lines));
    shape.position.copy(p); group.add(shape); shapes.push(shape);
    return shape;
  };
  const bead = new T.SphereGeometry(.085,8,6);
  const signal = (path:T.Vector3[]) => {
    segment(path);
    const dot = new T.Mesh(bead,glass);
    group.add(dot); signals.push({dot,path});
  };
  const n = compact ? 8 : 16;
  if (id === "about") {
    for (let i=0;i<n*2;i++) positions.push(vector(Math.random()*22-11,Math.random()*9-4,Math.random()*6-5));
    positions.forEach((p,i) => positions.slice(i+1).filter(q=>p.distanceTo(q)<5).slice(0,3).forEach(q=>signal([p,q])));
  } else if (id === "projects" || id === "game") {
    for (let i=-12;i<=12;i++) {
      segment([vector(i,-2,-16),vector(i,-2,8)]);
      segment([vector(-12,-2,i),vector(12,-2,i)]);
    }
    for (let i=0;i<n;i++) {
      const p=vector((i%2?1:-1)*(3+i%6), Math.sin(i*2)*3, -i%7);
      place(id==="projects"?new T.BoxGeometry(1,1,1):new T.OctahedronGeometry(.65),p);
      if(id==="projects") signal([p.clone().add(vector(-3,0,-2)),p]);
    }
  } else if (id === "skills") {
    for(let i=0;i<5;i++) {
      const path=Array.from({length:81},(_,j)=>vector(Math.cos(j*Math.PI/40)*(4+i),Math.sin(j*Math.PI/40)*(1+i*.25),Math.sin(j*Math.PI/40)*3));
      const orbit=new T.Line(new T.BufferGeometry().setFromPoints(path),lines);
      orbit.rotation.z=i*.38; group.add(orbit);
      const canvas=document.createElement("canvas"); canvas.width=192; canvas.height=80;
      const ctx=canvas.getContext("2d")!;
      ctx.font="bold 38px monospace"; ctx.fillStyle="white"; ctx.textAlign="center";
      ctx.fillText(["⚛","SQL","Py","BI","TS"][i],96,52);
      const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}));
      sprite.position.copy(path[i*15]);sprite.scale.set(1.5,.65,1);orbit.add(sprite);shapes.push(orbit);
    }
  } else if(id==="education") {
    for(let i=0;i<n;i++) {
      const x=(i-n/2)*1.3, y=Math.sin(i)*2, z=-i%5;
      signal([vector(x,-7,z),vector(x,y-1,z),vector(x+1,y,z),vector(x+1,8,z)]);
    }
  } else if(id==="certifications") {
    for(let i=0;i<n;i++) place(new T.OctahedronGeometry(.65+i%3*.2),vector(Math.cos(i*2)*8,Math.sin(i*3)*4,-i%6)).scale.y=1.8;
  } else if(id==="contact") {
    const surface=new T.PlaneGeometry(25,15,compact?22:44,compact?12:24);
    const mesh=new T.Mesh(surface,glass);mesh.rotation.x=-.8;mesh.position.set(0,-2,-3);group.add(mesh);shapes.push(mesh);
  }
  for(let i=0;i<n*(id==="achievements"?20:4);i++) positions.push(vector(Math.random()*24-12,Math.random()*12-6,Math.random()*12-8));
  const stars=new T.Points(new T.BufferGeometry().setFromPoints(positions),glow);group.add(stars);
  return {group, update(time:number, fade:number, colors:T.Color[], pointer:T.Vector2, scroll:number, pulse:number) {
    lines.color.copy(colors[0]); glass.color.copy(colors[1]); glow.color.copy(colors[2]); lamp.color.copy(colors[0]);
    lamp.position.x=pointer.x*7; lamp.intensity=80+pulse*120;
    lines.opacity=fade*(id==="game"?.22+pulse*.25:.25);glass.opacity=fade*.32;glow.opacity=fade*(.48+.16*Math.sin(time*1.3));
    stars.rotation.y=Math.sin(time*.05)*.15;
    if(id==="achievements") stars.scale.setScalar(1+.12*Math.sin(time*.4));
    signals.forEach(({dot,path},i)=>{
      const phase=((time*.19+i*.23+(id==="education"?scroll*2:0))%1)*(path.length-1);
      dot.position.lerpVectors(path[Math.floor(phase)],path[Math.floor(phase)+1],phase%1);
    });
    shapes.forEach((shape,i)=>{
      if(id==="contact" && shape instanceof T.Mesh){
        const pos=shape.geometry.attributes.position;
        for(let k=0;k<pos.count;k++){const x=pos.getX(k),y=pos.getY(k);pos.setZ(k,Math.sin(x*.5+time*.45)+.6*Math.cos(y*.8-time*.4)+Math.sin(Math.hypot(x-pointer.x*8,y-pointer.y*4)*2-time*2)*(.15+pulse*.4));}
        pos.needsUpdate=true;shape.geometry.computeVertexNormals();
      } else {shape.rotation.y=time*.14+i;shape.rotation.z=Math.sin(time*.25+i)*.25+i*.38;}
      if(id==="skills") {const sprite=shape.children[0] as T.Sprite;sprite.material.color.copy(colors[i%3]);sprite.material.opacity=fade*.6;}
    });
  }, dispose(){const geometries=new Set<T.BufferGeometry>();group.traverse(obj=>{if(obj instanceof T.Sprite){obj.material.map?.dispose();obj.material.dispose();}else if("geometry" in obj)geometries.add(obj.geometry as T.BufferGeometry);});geometries.forEach(g=>g.dispose());bead.dispose();lines.dispose();glass.dispose();glow.dispose();}};
}
