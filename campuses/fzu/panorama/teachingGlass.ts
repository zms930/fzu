import * as T from "three";

// Shader uses campus coordinates so highlights follow the orbit, while the
// floor and ceiling bands stay fixed. No additional geometry or render passes.
export function teachingGlass(root: T.Object3D, dusk: { value: number }) {
  const originals = new Map<T.MeshStandardMaterial, T.MeshStandardMaterial>();
  root.traverse((o) => {
    if (
      !(o instanceof T.Mesh) ||
      !(o.material instanceof T.MeshStandardMaterial)
    )
      return;
    const source = o.material;
    if (!["glass", "glass2", "officeGlass", "officeLit"].includes(source.name))
      return;
    const cached = originals.get(source);
    if (cached) {
      o.material = cached;
      return;
    }
    const mat = source.clone();
    originals.set(source, mat);
    o.material = mat;
    mat.roughness = 0.21;
    mat.metalness = 0.19;
    mat.customProgramCacheKey = () => "teaching-panes-v1";
    mat.onBeforeCompile = (s) => {
      s.uniforms.evening = dusk;
      s.vertexShader =
        "varying vec3 paneWorld;\n" +
        s.vertexShader.replace(
          "#include <project_vertex>",
          `
        #include <project_vertex>
        vec4 panePoint=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          panePoint=instanceMatrix*panePoint;
        #endif
        paneWorld=(modelMatrix*panePoint).xyz;
      `,
        );
      s.fragmentShader =
        "uniform float evening; varying vec3 paneWorld;\n" +
        s.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          `
        #include <emissivemap_fragment>
        vec3 wn=transformDirectionByInverseViewMatrix(normal,viewMatrix);
        vec3 incident=transformDirectionByInverseViewMatrix(-normalize(vViewPosition),viewMatrix);
        if(isOrthographic)incident=transformDirectionByInverseViewMatrix(vec3(0.,0.,-1.),viewMatrix);
        vec3 reflected=reflect(incident,wn);
        float h=paneWorld.y-.2;
        float face=1.-smoothstep(.18,.65,abs(wn.y));
        float nearWeight=1.-smoothstep(.18,.82,fwidth(h));
        float floorY=mod(h,4.35);
        float topLight=smoothstep(1.1,3.65,floorY);
        float phase=dot(paneWorld.xz,wn.xz);
        float floorSeed=fract(sin(floor(h/4.35)*11.7+floor(phase*.25)*.17)*47.3);
        float strip=smoothstep(3.22,3.33,floorY)*(1.-smoothstep(3.43,3.53,floorY));
        float foliage=.045*sin(17.*reflected.x+phase*.15)+.024*sin(37.*reflected.z+phase*.23);
        float skyBand=smoothstep(-.55,.16,reflected.y+foliage+.23*topLight);
        vec3 skyTint=mix(vec3(.086,.15,.21),vec3(.22,.095,.056),evening);
        vec3 bounced=mix(vec3(.016,.035,.031),skyTint,skyBand);
        float grazing=pow(1.-clamp(dot(-incident,wn),0.,1.),3.);
        diffuseColor.rgb*=mix(1.,.67+.38*topLight,face*nearWeight);
        totalEmissiveRadiance*=mix(1.,.30+.33*floorSeed+.28*strip,face*nearWeight);
        totalEmissiveRadiance+=face*bounced*(.36+.62*grazing)*(.45+.55*nearWeight);
      `,
        );
    };
  });
}
