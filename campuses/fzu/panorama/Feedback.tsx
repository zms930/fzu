import { createPortal } from "react-dom";
import React, { useRef, useState, useEffect, useMemo } from "react";
import { MessagesSquare, X, MapPin, ImagePlus, Sparkles } from "lucide-react";
import { request } from "./Club";
import { submitPlace } from "./submitPlace";
import places from "./places.registry.json";
import "./feedback.css";

const modes = ["提建议", "许心愿", "传素材"];
const icons = [MessagesSquare, Sparkles, ImagePlus];
function PlaceForm({
  wish,
  hidden,
  initial,
}: {
  wish: boolean;
  hidden: boolean;
  initial?: string;
}) {
  const [query, search] = useState(""),
    [id, pick] = useState(initial || "");
  const [files, change] = useState<File[]>([]),
    [note, write] = useState("");
  const [error, fail] = useState(""),
    [busy, lock] = useState(false),
    [ticket, done] = useState("");
  const place = places.find((p) => p.id === id);
  const key = query
    .trim()
    .replace(/忘舒湖|不三不四湖/g, "望舒湖")
    .toLowerCase();
  const matches = places
    .filter((p) => p.n.toLowerCase().includes(key))
    .slice(0, key ? places.length : 12);
  const thumbs = useMemo(
    () => files.map((f) => URL.createObjectURL(f)),
    [files],
  );
  useEffect(
    () => () => thumbs.forEach((t) => URL.revokeObjectURL(t)),
    [thumbs],
  );
  function add(next: File[]) {
    if (next.some((f) => !f.size)) return fail("文件为空，请重新选择");
    if (
      next.some(
        (f) =>
          !(
            /^(image\/(jpeg|png|webp)|video\/(mp4|quicktime|webm))$/i.test(
              f.type,
            ) ||
            (!f.type && /\.(jpe?g|png|webp|mp4|mov|webm)$/i.test(f.name))
          ),
      )
    )
      return fail("请选择 JPG、PNG、WebP 照片或 MP4、MOV、WebM 视频");
    if (
      next.length > 6 ||
      next.reduce((sum, f) => sum + f.size, 0) > 120 * 1024 ** 2
    )
      return fail("最多 6 个文件，合计不超过 120 MB");
    fail("");
    change(next);
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !place || ticket) return;
    if (wish ? !note.trim() : !files.length)
      return fail(wish ? "请写下你的心愿" : "请先添加照片或视频");
    const form = new FormData();
    form.set("place", place.id);
    form.set("kind", wish ? "wish" : "correction");
    form.set("description", note.trim());
    files.forEach((file) => form.append("photo", file));
    lock(true);
    fail("");
    try {
      done(await submitPlace(form));
      change([]);
      write("");
    } catch (err) {
      fail(
        err instanceof Error && !(err instanceof TypeError)
          ? err.message
          : "连接中断，草稿已保留，请重试",
      );
    } finally {
      lock(false);
    }
  }
  return (
    <form hidden={hidden} onSubmit={submit}>
      {!ticket && (
        <p className="wishLead">
          {wish
            ? "想让这里多点什么？写下你希望在校园里体验的事。"
            : "发现模型与实景有出入？上传照片或视频，帮我们还原校园。"}
        </p>
      )}
      {ticket ? (
        <div role="status">
          <strong>
            {place?.n} · 已收到{wish ? "心愿" : "素材"}
          </strong>
          <p>回执编号 {ticket}</p>
          <button
            type="button"
            onClick={() => {
              done("");
              pick(initial || "");
              search("");
            }}
          >
            再写一份
          </button>
        </div>
      ) : (
        <>
          {!place ? (
            <>
              <label>
                选择地点
                <input
                  type="search"
                  placeholder="搜索全部地点，如图书馆、秋千"
                  autoComplete="off"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <div className="wishPlaces">
                {matches.map((p) => (
                  <button type="button" key={p.id} onClick={() => pick(p.id)}>
                    <MapPin size={15} />
                    {p.n}
                  </button>
                ))}
                {!matches.length && <p>没有找到这个地点，试试更短的名称。</p>}
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                className="wishSelected"
                disabled={busy}
                onClick={() => pick("")}
              >
                {place.n} · 更换地点
              </button>
              <label>
                {wish ? "我的心愿" : "素材说明（选填）"}
                <textarea
                  disabled={busy}
                  required={wish}
                  maxLength={1000}
                  value={note}
                  onChange={(e) => write(e.target.value)}
                  placeholder={
                    wish
                      ? "希望在这里增加什么体验？"
                      : "可以说说拍摄方向，或模型哪里需要修正。"
                  }
                />
              </label>
              <label className="wishFiles">
                <strong>
                  <ImagePlus size={18} /> 添加照片或视频
                  {wish ? "（选填）" : "（必选）"}
                </strong>
                <input
                  aria-label="选择照片或视频"
                  type="file"
                  multiple
                  disabled={busy}
                  accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm,.mov"
                  onChange={(e) => {
                    add([...files, ...Array.from(e.target.files || [])]);
                    e.target.value = "";
                  }}
                />
                <br />
                JPG / PNG / WebP · MP4 / MOV / WebM
                <br />
                最多 6 个文件，合计 120 MB
              </label>
              <section className="photoList">
                {files.map((f, i) => (
                  <button
                    type="button"
                    key={thumbs[i]}
                    title={f.name}
                    aria-label={"移除素材" + (i + 1)}
                    disabled={busy}
                    onClick={() => add(files.filter((_, j) => i !== j))}
                  >
                    {f.type.startsWith("video/") ||
                    /\.(mp4|mov|webm)$/i.test(f.name) ? (
                      <>
                        <video
                          muted
                          playsInline
                          preload="metadata"
                          src={thumbs[i]}
                        />
                        <b>视频</b>
                      </>
                    ) : (
                      <img alt={f.name} src={thumbs[i]} />
                    )}
                    <X size={16} />
                  </button>
                ))}
              </section>
              <p>
                按地点私密保存，仅项目组可见。视频会去除声音和位置标签。请只上传有权分享的素材，避开人脸和个人信息。
              </p>
              {error && <p role="alert">{error}</p>}
              <button disabled={busy}>
                {busy ? "提交中…" : wish ? "送出心愿" : "提交勘误"}
              </button>
            </>
          )}
        </>
      )}
    </form>
  );
}
export function Feedback({ initial }: { initial?: string }) {
  const [mode, choose] = useState(initial ? 2 : 0);
  const dialog = useRef<HTMLDialogElement>(null);
  const [status, set] = useState(""),
    [busy, lock] = useState(false);
  return (
    <>
      <button
        type="button"
        className={initial ? "reportPlace" : "feedbackBox"}
        onClick={() => {
          dialog.current?.showModal();
        }}
      >
        <MessagesSquare size={16} />
        心愿箱
      </button>
      {createPortal(
        <dialog
          className="feedbackSheet"
          ref={dialog}
          aria-label="心愿箱"
          onKeyDown={(e) => e.stopPropagation()}
        >
          <button
            aria-label="关闭心愿箱"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
          <small>福州大学 · 旗山校区</small>
          <h2>心愿箱</h2>
          <div className="wishModes">
            {modes.map((m, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={m}
                  aria-pressed={mode === i}
                  onClick={() => choose(i)}
                >
                  <Icon size={17} />
                  {m}
                </button>
              );
            })}
          </div>
          <form
            hidden={mode !== 0}
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              const f = e.currentTarget,
                data = new FormData(f);
              lock(true);
              set("");
              try {
                const result = await request("feedback", {
                  topic: data.get("topic"),
                  text: data.get("text"),
                  device: data.has("device")
                    ? navigator.userAgent.slice(0, 220) +
                      " " +
                      innerWidth +
                      "×" +
                      innerHeight
                    : "",
                });
                set("已收到，谢谢你的建议！编号 " + result.ref);
                f.reset();
              } catch (e) {
                set(
                  e instanceof TypeError
                    ? "连接中断，草稿已保留，请重试"
                    : e instanceof Error
                      ? e.message
                      : "提交失败，请稍后重试",
                );
              } finally {
                lock(false);
              }
            }}
          >
            <select aria-label="问题类型" name="topic" disabled={busy}>
              {[
                "跑酷与手势",
                "弹窗与广告",
                "校园漫游",
                "账号与榜单",
                "建模与故事",
                "其他建议",
              ].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <textarea
              disabled={busy}
              required
              minLength={3}
              name="text"
              maxLength={1800}
              placeholder="希望新增什么内容？玩游戏时遇到了什么 Bug？"
            />
            <label>
              <input type="checkbox" name="device" disabled={busy} />
              附带浏览器信息与屏幕尺寸
            </label>
            <p>仅项目组可见，请勿填写密码或联系方式。</p>
            <button disabled={busy}>{busy ? "提交中…" : "提交建议"}</button>
            <div role="status">{status}</div>
          </form>
          <PlaceForm initial={initial} wish hidden={mode !== 1} />
          <PlaceForm initial={initial} wish={false} hidden={mode !== 2} />
        </dialog>,
        document.body,
      )}
    </>
  );
}
