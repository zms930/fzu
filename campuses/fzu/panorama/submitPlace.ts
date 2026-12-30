import {api} from "./api";
export async function submitPlace(form: FormData) {
  const res = await api("/api/corrections", {
    method: "POST",
    headers: { "X-Campus-Upload": "fzu" },
    body: form,
    signal: AbortSignal.timeout?.(600000),
  });
  if (!res.ok)
    throw Error(
      res.status === 415
        ? "素材无法读取，请检查照片格式或将视频转为 H.264 MP4 后重试"
        : res.status === 413
          ? "素材过大，请压缩或分批提交"
          : res.status === 429
            ? "提交过于频繁，请稍后再试"
            : res.status === 503
              ? "投稿较多，请稍后重试，已保留本次内容"
              : "暂时无法接收，请稍后重试",
    );
  const data = await res.json();
  if (!data.ticket) throw Error("未收到回执，请重试");
  return String(data.ticket);
}
