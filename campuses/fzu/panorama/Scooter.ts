import * as T from "three";
export function scooter() {
  const frame = new T.Group(),
    wheels: T.Group[] = [];
  const paint = 0x078e91,
    ink = 0x16313e,
    cream = 0xffecbf,
    silver = 0x9bbcc2;
  const sphere = new T.SphereGeometry(1, 20, 12),
    box = new T.BoxGeometry(),
    rod = new T.CylinderGeometry(1, 1, 1, 16);
  function make(
    o: T.Group,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    g: T.BufferGeometry = sphere,
  ) {
    const m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        color: c,
        metalness: c === silver ? 0.7 : 0.16,
        roughness: 0.35,
      }),
    );
    if(c===paint)m.userData.fabric='paint'
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    o.add(m);
    return m;
  }
  for (const s of [-1, 1]) {
    const hub = new T.Group();
    hub.position.set(0, 0.31, s * 0.72);
    frame.add(hub);
    wheels.push(hub);
    make(
      hub,
      ink,
      0,
      0,
      0,
      1,
      1,
      1,
      new T.TorusGeometry(0.223, 0.069, 10, 28),
    ).rotation.y = Math.PI / 2;
    make(hub, silver, 0, 0, 0, 0.174, 0.126, 0.174, rod).rotation.z =
      Math.PI / 2;
    for (let k = 0; k < 5; k++) {
      const a = k * Math.PI * 0.4;
      make(
        hub,
        ink,
        0,
        0.12 * Math.cos(a),
        0.12 * Math.sin(a),
        0.14,
        0.057,
        0.03,
        box,
      ).rotation.x = a;
    }
    make(hub, paint, 0, 0, 0, 0.09, 0.18, 0.09, rod).rotation.z = Math.PI / 2;
    make(
      frame,
      silver,
      s * 0.12,
      0.54,
      0.68,
      0.027,
      0.55,
      0.027,
      rod,
    ).rotation.x = -0.21;
    make(
      frame,
      ink,
      s * 0.397,
      1.27,
      0.51,
      0.023,
      0.38,
      0.023,
      rod,
    ).rotation.z = -s * 0.35;
    make(frame, ink, s * 0.46, 1.46, 0.51, 0.112, 0.079, 0.047);
    make(frame, silver, s * 0.46, 1.46, 0.473, 0.092, 0.056, 0.019);
    make(frame, 0xffb22f, s * 0.237, 0.75, -0.873, 0.063, 0.044, 0.053);
    make(
      frame,
      ink,
      s * 0.33,
      1.26,
      0.39,
      0.047,
      0.225,
      0.047,
      rod,
    ).rotation.z = 1.57;
  }
  make(frame, paint, 0, 0.34, 0.1, 0.48, 0.135, 1.12, box);
  make(frame, ink, 0, 0.41, 0.1, 0.46, 0.03, 1.05, box);
  make(frame, paint, 0, 0.6, -0.43, 0.335, 0.316, 0.56);
  make(frame, cream, 0, 0.76, -0.42, 0.341, 0.185, 0.54);
  make(frame, ink, 0, 0.86, -0.31, 0.334, 0.119, 0.51);
  make(frame, paint, 0, 0.81, 0.596, 0.31, 0.535, 0.176).rotation.x = -0.25;
  make(frame, cream, 0, 1.24, 0.515, 0.312, 0.17, 0.164);
  make(frame, ink, 0, 1.26, 0.66, 0.15, 0.134, 0.05);
  make(frame, 0xffef93, 0, 1.26, 0.686, 0.124, 0.111, 0.046);
  make(frame, ink, 0, 0.656, -0.954, 0.177, 0.082, 0.042);
  make(frame, 0xef244d, 0, 0.663, -0.974, 0.15, 0.055, 0.041);
  make(frame, cream, 0, 0.515, -0.944, 0.227, 0.106, 0.024, box);
  // Inset enamel side panels, wheel trim and twin tail reflectors.
  const rim=new T.TorusGeometry(.17,.012,6,24)
  for(const wheel of wheels)for(const side of [-1,1]){
    make(wheel,cream,side*.074,0,0,1,1,1,rim).rotation.y=Math.PI/2
  }
  for(const side of [-1,1]){
    make(frame,paint,side*.322,.676,-.45,.034,.113,.252)
    make(frame,cream,side*.355,.684,-.46,.009,.021,.135).rotation.x=-.14
    make(frame,ink,side*.13,.512,-.972,.043,.022,.009)
  }
  const light=make(frame,0xffbca2,0,.67,-1.014,.103,.018,.008)
  light.material.emissive.setHex(0xff5532)
  make(frame,ink,0,.514,-.972,.114,.017,.009,box)
  make(frame,0xffebbf,0,1.266,.72,.091,.078,.02)
  return {
    frame,
    spin: (d: number) => wheels.forEach((o) => (o.rotation.x += d / 0.29)),
  };
}
