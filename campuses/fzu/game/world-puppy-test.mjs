// Node 24. Exercise the two face rigs directly, without a renderer or accounts.
import assert from "node:assert/strict"
import {Group,MeshStandardMaterial,Box3,Vector3} from "three"
import {details,expression} from "../panorama/Companions.ts"

for(const race of [false,true]){
  const model=new Group(),fur=new MeshStandardMaterial()
  const choose=details(model,fur,race)
  const animate=expression(model)
  const parts=model.children[0].children
  const visible=slot=>parts.filter(m=>m.visible&&m.userData.slot===slot)
  const face=parts.find(m=>m.userData.puppySmile)
  assert(face&&!face.userData.motion,"Smile must have its own pivot")
  for(const id of [0,3,1,3,2,3,0,3]){
    choose(id,false,false,6,0,2)
    model.rotation.y=race?Math.PI:0
    model.updateMatrixWorld()
    const knot=new Box3().setFromObject(visible("cap6")[0]).getCenter(new Vector3())
    assert.equal(knot.x>0,!race||id===3,"ribbon flipped or carried over from puppy")
    if(id===3){
      const ears=parts.filter(m=>m.visible&&m.userData.motion==="ear")
      assert.equal(ears.length,2)
      animate(2.97,id)
      for(const ear of ears)assert(ear.rotation.z*ear.userData.side>.045)
    }
    assert.equal(visible("puppyEyes").length,id===3?2:0)
    assert.equal(visible("eyes").length,id===3?0:2)
    assert.equal(face.visible,id===3)
    for(const t of [0,3,3.53,3.67,3.8,4.2,7.9]){
      animate(t,id)
      model.updateMatrixWorld()
      assert(parts.every(m=>m.matrixWorld.elements.every(Number.isFinite)))
      if(id===3){
        const blink=t===3.53||t===3.8
        assert(visible("puppyEyes").every(m=>blink?m.scale.y<.12:m.scale.y>.98))
        assert.equal(face.scale.y,1)
      }
    }
    for(const faceId of [1,2,6]){
      choose(id,faceId!==6,false,4,faceId,2)
      assert.equal(visible("puppyEyes").length+visible("eyes").length,0)
    }
  }
  for(const m of parts){
    assert(m.geometry.attributes.position.array.every(Number.isFinite))
    m.geometry.dispose()
  }
  new Set(parts.map(m=>m.material)).forEach(m=>m.dispose())
  console.log(race?"race":"walk","head slots, smile, double blink, ears, ribbon, visor and finite transforms OK")
}
