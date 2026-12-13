import * as T from "three";

// A repeatable noise texture supplies cloud density, wavelets and surface grain.
function noise() {
  let seed = 1773,
    bytes = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < bytes.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    bytes[i] = seed >>> 24;
  }
  let tex = new T.DataTexture(bytes, 256, 256);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
const grain = noise();
export function surface() {
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  material.onBeforeCompile = (s) => {
    s.uniforms.grain = { value: grain };
    s.vertexShader =
      "varying vec3 loc;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nloc=position;",
      );
    s.fragmentShader =
      "varying vec3 loc;uniform sampler2D grain;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `
#include <color_fragment>
vec2 p=loc.xz+loc.y*vec2(.61,.44);
vec3 rnd=texture2D(grain,p*.24).rgb;
float patches=texture2D(grain,p*.0017).g;
float grass=step(diffuseColor.r*1.06,diffuseColor.g)*step(diffuseColor.b,diffuseColor.r);
float rough=0.78+.30*rnd.r+.14*rnd.g+(patches-.5)*(.13+.58*grass);
diffuseColor.rgb*=rough;
`,
      );
  };
  return material;
}
export function lighting(scene, renderer) {
  const sun = new T.DirectionalLight(0xffe2b2, 3.05);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -62,
    right: 62,
    top: 62,
    bottom: -62,
    near: 1,
    far: 380,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00048;
  sun.shadow.normalBias = 0.055;
  sun.shadow.mapSize.set(1024, 1024);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  scene.add(sun, sun.target, new T.HemisphereLight(0xd7ebff, 0xffe1c7, 1.7));
  scene.fog = new T.Fog("#f6e5ce", 55, 450);
  const uniforms = { grain: { value: grain }, clock: { value: 0 } };
  const glsl = `varying vec3 ray; uniform sampler2D grain;uniform float clock;
float cloud(vec2 p){return dot(vec4(texture2D(grain,p).x,texture2D(grain,p*2.2).y,texture2D(grain,p*4.6).z,texture2D(grain,p*9.).a),vec4(.51,.27,.15,.07));}
const vec3 sun=vec3(-.78,.48,.40);
`;
  function layer(geometry, fragmentShader, sky) {
    let mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        uniforms,
        side: T.DoubleSide,
        depthWrite: !sky,
        vertexShader: `varying vec3 ray;
void main(){vec4 p=modelMatrix*vec4(position,1.);ray=p.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*p;}`,
        fragmentShader:
          glsl +
          "void main(){vec3 dir=normalize(ray);float shine=max(dot(dir,sun),0.);" +
          fragmentShader +
          "}",
      }),
    );
    mesh.renderOrder = sky ? -10 : -5;
    scene.add(mesh);
    return mesh;
  }
  const sky = layer(
    new T.SphereGeometry(1200, 32, 20),
    `
float h=max(0.,dir.y);
vec3 color=mix(vec3(1.,.90,.76),vec3(.26,.63,.91),1.-exp(-4.8*h));
color=mix(color,vec3(.11,.36,.71),smoothstep(.22,1.,h));
vec2 uv=dir.xz/(h+.03)*vec2(.011,.023)+clock*.00022;
float f=cloud(uv);
color=mix(color,mix(vec3(.83,.86,.91),vec3(1.,.97,.91),smoothstep(.49,.74,f)),smoothstep(.51,.71,f)*smoothstep(.03,.3,h)*.88);
color+=vec3(.32,.23,.13)*pow(shine,9.)+vec3(.75,.56,.33)*pow(shine,250.);
gl_FragColor=vec4(color,1.);`,
    true,
  );
  const ocean = layer(
    new T.PlaneGeometry(2600, 2600),
    `
vec2 uv=(ray.xz+cameraPosition.xz)*vec2(.007,.022);
float f=cloud(uv+clock*.002)+cloud(uv.yx*.51-clock*.003);
float glint=smoothstep(1.17,1.49,f);
vec3 c=mix(vec3(.05,.31,.44),vec3(.12,.67,.72),smoothstep(.6,1.4,f));
c+=glint*vec3(.87,.8,.65)*(.4+pow(shine,4.));
c=mix(c,vec3(.55,.77,.88),pow(1.-abs(dir.y),8.)*.63);
gl_FragColor=vec4(mix(c,vec3(.96,.88,.77),smoothstep(150.,1050.,length(ray))),1.);`,
    false,
  );
  ocean.rotation.x = -Math.PI / 2;
  return (camera, now, dirty, quality) => {
    const resolution = [768, 1280, 2048][quality];
    if (sun.shadow.mapSize.x !== resolution) {
      sun.shadow.mapSize.set(resolution, resolution);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      dirty = true;
    }
    const { x, y, z } = camera.position;
    sky.position.copy(camera.position);
    ocean.position.set(x, 0, z);
    uniforms.clock.value = now * 0.001;
    if (dirty || sun.target.position.distanceTo(camera.position) > 19) {
      sun.target.position.set(x, y, z);
      sun.position.set(x - 156, y + 96, z + 80);
      renderer.shadowMap.needsUpdate = true;
    }
  };
}
