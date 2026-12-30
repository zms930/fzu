import * as T from "three"

// Build a small top-down height field only when landing or walking on a roof.
// Use the rendered triangles, including transformed and instanced parapets.
export function roofProbe(groups:T.Object3D[]){
  const n=180,scale=5,heights=new Float32Array(n*n)
  let left=Infinity,top=Infinity
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  const matrix=new T.Matrix4(),bounds=new T.Box3(),tile=new T.Box3()
  function raster(g:T.BufferGeometry,m:T.Matrix4){
    const p=g.getAttribute("position"),idx=g.index
    if(!p)return
    if(!g.boundingBox)g.computeBoundingBox()
    if(!bounds.copy(g.boundingBox!).applyMatrix4(m).intersectsBox(tile))return
    function vertex(v:T.Vector3,i:number){
      v.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(m)
      v.x=v.x*scale-left;v.z=v.z*scale-top
    }
    for(let i=0,len=idx?idx.count:p.count;i<len;i+=3){
      vertex(a,i);vertex(b,i+1);vertex(c,i+2)
      if(Math.max(a.y,b.y,c.y)<3)continue
      const x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x))),x1=Math.min(n-1,Math.max(a.x,b.x,c.x))
      const z0=Math.max(0,Math.ceil(Math.min(a.z,b.z,c.z))),z1=Math.min(n-1,Math.max(a.z,b.z,c.z))
      if(x0>x1||z0>z1)continue
      const u=b.x-a.x,v=b.z-a.z,w=c.x-a.x,h=c.z-a.z,d=u*h-v*w
      if(Math.abs(d)<1e-7)continue
      for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
        const s=((x-a.x)*h-(z-a.z)*w)/d,t=((z-a.z)*u-(x-a.x)*v)/d
        if(s<-.00001||t<-.00001||s+t>1.00001)continue
        const k=z*n+x
        heights[k]=Math.max(heights[k],a.y+s*(b.y-a.y)+t*(c.y-a.y))
      }
    }
  }
  // A single instanced mesh can span the entire campus. Index its actual
  // transformed bounds once, then rasterize only cells overlapping this tile.
  const grid=new WeakMap<T.InstancedMesh,{
    matrix:T.Matrix4;version:number;count:number;cells:Map<number,number[]>
  }>()
  const nearby=new Set<number>()
  function indices(o:T.InstancedMesh){
    const step=40
    let index=grid.get(o)
    if(!index||index.version!==o.instanceMatrix.version||index.count!==o.count||!index.matrix.equals(o.matrixWorld)){
      const cells=new Map<number,number[]>()
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,matrix)
        bounds.copy(o.geometry.boundingBox!).applyMatrix4(matrix.premultiply(o.matrixWorld))
        if(bounds.max.y<3)continue
        for(let u=Math.floor(bounds.min.x/step);u<=Math.floor(bounds.max.x/step);u++){
          for(let v=Math.floor(bounds.min.z/step);v<=Math.floor(bounds.max.z/step);v++){
            const key=u*65536+v
            const ids=cells.get(key)
            if(ids)ids.push(i)
            else cells.set(key,[i])
          }
        }
      }
      index={matrix:o.matrixWorld.clone(),version:o.instanceMatrix.version,count:o.count,cells}
      grid.set(o,index)
    }
    nearby.clear()
    for(let u=Math.floor(tile.min.x/step);u<=Math.floor(tile.max.x/step);u++){
      for(let v=Math.floor(tile.min.z/step);v<=Math.floor(tile.max.z/step);v++){
        const ids=index.cells.get(u*65536+v)
        if(ids)for(const i of ids)nearby.add(i)
      }
    }
    return nearby
  }
  function rebuild(x:number,z:number){
    left=x-n/2;top=z-n/2;heights.fill(0)
    tile.min.set(left/scale,3,top/scale);tile.max.set((left+n)/scale,150,(top+n)/scale)
    for(const group of groups){
      group.updateWorldMatrix(true,true)
      group.traverseVisible(o=>{
        if(!(o instanceof T.Mesh))return
        if(o instanceof T.InstancedMesh){
          if(o.count>256){
            for(const i of indices(o)){
              o.getMatrixAt(i,matrix)
              raster(o.geometry,matrix.premultiply(o.matrixWorld))
            }
            return
          }
          if(!o.boundingBox)o.computeBoundingBox()
          if(!bounds.copy(o.boundingBox!).applyMatrix4(o.matrixWorld).intersectsBox(tile))return
          for(let i=0;i<o.count;i++){
            o.getMatrixAt(i,matrix)
            raster(o.geometry,matrix.premultiply(o.matrixWorld))
          }
        }else raster(o.geometry,o.matrixWorld)
      })
    }
  }
  return (x:number,z:number,fresh=false)=>{
    const i=Math.round(x*scale),j=Math.round(z*scale)
    if(fresh||i-left<6||j-top<6||i-left>=n-6||j-top>=n-6)rebuild(i,j)
    const k=(j-top)*n+i-left,y=heights[k]
    // Sloped, narrow and stepped roof elements are valid supports too.
    return y>=3?y:0
  }
}
