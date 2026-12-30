import * as T from "three";
// Depth-aware contact shadow approximation in view space. The radius is in metres.
export function pipeline(r) {
  const rt = new T.WebGLRenderTarget(1, 1, {
    samples: 2,
    depthTexture: new T.DepthTexture(1, 1),
    type: T.HalfFloatType,
  });
  const u = {
    colorTex: { value: rt.texture },
    depthTex: { value: rt.depthTexture },
    inv: { value: new T.Matrix4() },
    pixels: { value: new T.Vector2() },
    focal: { value: 0 },
    toon: { value: false },
    perspective: { value: 1 },
  };
  const screen = new T.Scene(),
    eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const mat = new T.ShaderMaterial({
    uniforms: u,
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
 varying vec2 v;
 uniform sampler2D colorTex,depthTex;
 uniform mat4 inv;
 uniform vec2 pixels;
 uniform float focal,perspective;
 uniform bool toon;
 vec3 pos(vec2 uv){
  vec4 p=inv*vec4(uv*2.-1.,texture2D(depthTex,uv).r*2.-1.,1.);
  return p.xyz/p.w;
 }
 void main(){
  vec3 p=pos(v);
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  float radius=clamp(focal*3.0/mix(1.,abs(p.z),perspective),3.,70.);
  float ao=0.;
  float theta=6.28318*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  for(int i=0;i<24;i++){
   theta+=2.399963;
   float t=(float(i)+.55)/24.;
   vec3 delta=pos(v+vec2(cos(theta),sin(theta))*pixels*(1.+radius*t*t))-p;
   float d=length(delta);
   ao+=max(0.,(dot(delta,n)-.035)/(d+.0001))*(1.-smoothstep(.6,5.,d));
  }
  vec3 c=texture2D(colorTex,v).rgb;
  if(p.z > -550.) c*=max(.43,1.-ao*.071);
  c=max(vec3(0.),c*1.08-.019);
  c*=1.-.21*dot(v-.5,v-.5);
  if(toon){
    // Depth discontinuities outline silhouettes without drawing mesh triangles.
    float edge=0.;
    for(int j=0;j<4;j++){
      vec2 axis=j==0?vec2(1,0):j==1?vec2(-1,0):j==2?vec2(0,1):vec2(0,-1);
      edge=max(edge,abs(pos(v+axis*pixels*1.12).z-p.z)/max(1.,-p.z));
    }
    float l=dot(c,vec3(.299,.587,.114));
    c=max(vec3(0.),mix(vec3(l),c,1.42));
    c=mix(c,floor(c*9.+.5)/9.,.46);
    c=pow(c,vec3(.86))*.95+vec3(.055,.036,.045);
    c=mix(c,vec3(.028,.071,.108),.7*smoothstep(.009,.032,edge));
  }
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`,
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
  const wh = new T.Vector2();
  return (scene, camera, toon) => {
    u.toon.value = toon;
    r.getDrawingBufferSize(wh);
    rt.setSize(wh.x, wh.y);
    u.inv.value.copy(camera.projectionMatrixInverse);
    u.pixels.value.set(1 / wh.x, 1 / wh.y);
    u.focal.value = (wh.y * camera.projectionMatrix.elements[5]) / 2;
    u.perspective.value = camera.isPerspectiveCamera ? 1 : 0;
    r.setRenderTarget(rt);
    r.render(scene, camera);
    r.setRenderTarget(null);
    r.render(screen, eye);
  };
}
