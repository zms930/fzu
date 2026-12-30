import { outdoorPlaces } from "./outdoor";
import { footballPlaces } from "./football";
import { youth } from "./dining";
import { courtPOI } from "./courts";
import { dialPlace } from "./dial";
import { axisPlaces } from "./square";
import { wangshu } from "./wangshu";
import type { Building } from "./scene";
export function places(bs: Building[], d: any) {
  return [
    ...outdoorPlaces(bs),
    ...footballPlaces,
    youth,
    courtPOI,
    dialPlace(d),
    ...axisPlaces,
    wangshu(d.wangshu),
    {
      ...wangshu(d.wangshu),
      id: "wangshu-swing",
      n: "望舒湖秋千",
      x: 438,
      z: 1595,
      h: 3.2,
      aliases: "不三不四湖秋千 忘舒湖秋千 芭蕉",
      src: "湖畔草坪 · 位置依据全景估建",
    },
  ];
}
