import * as T from "three";
export function pipeline(
  r: T.WebGLRenderer,
): (scene: T.Scene, cam: T.Camera, toon: boolean) => void;
