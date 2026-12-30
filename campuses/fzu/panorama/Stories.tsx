import { request } from "./Club";
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  BookOpen,
  PenLine,
  Play,
  Pause,
  X,
  ChevronRight,
  Trash2,
} from "lucide-react";
import "./stories.css";
type Story = {
  text: string;
  year: string;
  author?: string;
  id?: number;
  owned?: number;
  character?: boolean;
};
export type PublicStory = Story & { id: number; place: string; author: string };
export function readStories(
  place?: string,
): Promise<{ account: string | null; items: PublicStory[] }> {
  return request(
    "stories" + (place ? "?place=" + encodeURIComponent(place) : ""),
  );
}
const scripts: Record<string, string[]> = {
  wangshu: [
    "第一次约在不三不四湖见面，我在三区那头等。他在四区那头等。发来一张湖面的照片，才发现我就在照片对岸。",
  ],
  "wangshu-swing": [
    "她说只荡五分钟。我帮她扶着书包，等到路灯亮了，谁也没提那五分钟。",
  ],
  "gate-35": [
    "第一次走进东门，我妈让我往前跑两步。后来才知道，她给我拍了一段背着书包进大学的视频。",
  ],
  w938330356: [
    "闭馆前五分钟，我们把摊了半桌的书收起来。走到楼下，才有人问，今晚的题谁会做？",
  ],
  w981986715: [
    "雨点打在屋顶上，最后一个三分球在篮筐上转了两圈。进没进记不清了，只记得那晚大家都没舍得走。",
  ],
  f60: [
    "报到那天我抱着一摞材料跑错了楼。给我指路的同学，后来成了我四年的室友。",
    "答辩结束，爸妈在楼下等我。爸爸举着手机录了半天，回家才发现按的是拍照。",
    "第一次面试前，在门口的台阶上背了二十遍自我介绍。最后说出口的第一句是“老师早”，那时已经下午了。",
  ],
  w1386307884: [
    "我们约好荷花开了就来拍毕业照。那天下了雨，最后拍的是六把伞。",
    "第一次和她散步到这里，想再多聊一会儿，我假装忘了回去的路。",
    "夏天晚自习结束，沿着荷塘走一圈，听完一首歌，再骑车回宿舍。",
  ],
  w938330355: [
    "赶完论文下楼，天刚蒙蒙亮。回头才发现，楼里还有好几扇亮着的窗。",
    "每次从东门回来，看见楼顶那一抹红，才觉得自己真的回学校了。",
  ],
};
// Fictional voices belong to the story collection, never to player accounts.
const narrators: Record<string, string[]> = {
  wangshu: ["榕榕"],
  "wangshu-swing": ["阿秋"],
  "gate-35": ["小岐"],
  w938330356: ["小满"],
  w981986715: ["阿远"],
  f60: ["小岐", "阿秋", "阿远"],
  w1386307884: ["小满", "榕榕", "阿秋"],
  w938330355: ["阿远", "小岐"],
};
export function campusVoices(id: string) {
  return (scripts[id] || []).map((text, i) => ({
    text,
    author: narrators[id][i],
    character: true,
    year: "",
  }));
}
const prompts: Record<string, string[]> = {
  wangshu: [
    "你第一次听见“不三不四湖”这个名字时，谁给你讲了它的来历？",
    "如果重走一次从三区到四区的路，你想和谁一起走？",
  ],
  "wangshu-swing": [
    "如果有人替你推一次秋千，你希望回头时看见谁？",
    "湖边的风吹过来时，你想起了哪个傍晚？",
  ],
  "gate-35": [
    "第一次从东门进来，谁走在你身边？",
    "离开学校的那天，行李箱里哪件东西最舍不得扔？",
  ],
  w938330355: [
    "那扇最晚熄灯的窗，曾经属于谁？",
    "还记得在哪一次下楼时，终于觉得这件事能做成了吗？",
  ],
  w938330356: [
    "你总坐在哪一排？旁边那张椅子呢？",
    "闭馆后走出图书馆，通常和谁去吃夜宵？",
  ],
  f60: [
    "办完最后一道手续后，你去了哪里？",
    "刚报到时，有没有人帮过手忙脚乱的你？",
  ],
  w1386307884: [
    "那年荷花开的时候，你和谁在这里散过步？",
    "有没有一次，你特意在这里绕了远路？",
  ],
  w981986715: [
    "球场上，谁总说再打一局就走？",
    "还记得下雨天，屋顶和篮球的声音吗？",
  ],
};
export function Stories({
  id,
  name,
  tour = false,
}: {
  id: string;
  name: string;
  tour?: boolean;
}) {
  const key = "fzu:stories:v1:" + id;
  const [mine, setMine] = useState<Story[]>(() => {
    try {
      const a = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(a)
        ? a
            .filter(
              (s) => typeof s?.text === "string" && typeof s.year === "string",
            )
            .map(({ text, year }) => ({ text, year }))
        : [];
    } catch {
      return [];
    }
  });
  const [published, setPublished] = useState<PublicStory[]>([]);
  const [account, identify] = useState<string | null>(null);
  const [pending, wait] = useState(false),
    [status, tell] = useState("");
  const items: Story[] = [
    ...published,
    ...mine,
    ...(published.length ? [] : campusVoices(id)),
  ];
  async function reload() {
    const data = await readStories(id);
    identify(data.account);
    setPublished(data.items);
  }
  async function changePublic(action: "publish" | "remove", story?: Story) {
    if (pending) return;
    wait(true);
    warn("");
    tell("");
    try {
      await request(
        "stories",
        action === "publish"
          ? { op: action, account, text: text.trim(), year, place: id }
          : { op: action, id: story?.id },
      );
      if (action === "publish") {
        write(false);
        edit("");
        date("");
      }
      ask(-1);
      window.dispatchEvent(new Event("story-change"));
      tell(
        action === "publish" ? "已署名发布，可播放弹幕。" : "已撤下这条故事。",
      );
      try {
        await reload();
      } catch {
        warn("列表暂未刷新，请稍后再打开。");
      }
    } catch (e) {
      warn(e instanceof Error ? e.message : "操作失败，请稍后重试");
    } finally {
      wait(false);
    }
  }
  const [writing, write] = useState(false),
    [text, edit] = useState(""),
    [year, date] = useState(""),
    [error, warn] = useState(""),
    [remove, ask] = useState(-1);
  const [page, flip] = useState(0);
  const modal = useRef<HTMLDialogElement>(null);
  function open() {
    write(false);
    ask(-1);
    warn("");
    tell("");
    identify(null);
    setPublished([]);
    wait(true);
    modal.current?.showModal();
    reload()
      .catch(() => warn("暂时无法读取校园故事，本机记录仍可用。"))
      .finally(() => wait(false));
  }
  function save(next: Story[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      warn("浏览器未能保存，文字仍在，请先复制留存。");
      return;
    }
    setMine(next);
    tell("已更新本机私藏，仅在此浏览器可见。");
    edit("");
    date("");
    write(false);
    ask(-1);
    warn("");
  }
  return (
    <>
      <button className="storyEntry" onClick={open}>
        <BookOpen size={16} />
        {tour ? name : "查看小故事"}
      </button>
      {createPortal(
        <>
          <dialog
            className="storySheet"
            onCancel={(e) => {
              if (pending) e.preventDefault();
            }}
            aria-label={name + "的小故事"}
            ref={modal}
          >
            <div className="storyHead">
              <span>福州大学　/　{name}</span>
              <button
                aria-label="关闭故事"
                disabled={pending}
                onClick={() => modal.current?.close()}
              >
                <X size={19} />
              </button>
            </div>
            <h2>{writing ? "留下你的小故事" : "这里的小故事"}</h2>
            {writing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!pending && text.trim())
                    save([{ text: text.trim(), year }, ...mine]);
                }}
              >
                <label>
                  故事发生在哪一年？（选填）
                  <input
                    disabled={pending}
                    inputMode="numeric"
                    pattern="[0-9]{4}"
                    maxLength={4}
                    placeholder="例如 2024"
                    value={year}
                    onChange={(e) => date(e.target.value)}
                  />
                </label>
                {prompts[id] && (
                  <div className="memoryPrompt">
                    {prompts[id][page]}{" "}
                    <button type="button" onClick={() => flip(1 - page)}>
                      换个问题
                    </button>
                  </div>
                )}
                <label>
                  你还记得这里的哪一刻？
                  <textarea
                    required
                    disabled={pending}
                    rows={5}
                    maxLength={300}
                    placeholder="那天，我在这里……"
                    value={text}
                    onChange={(e) => edit(e.target.value)}
                  />
                </label>
                <small className="storyPrivacy">
                  {text.length} / 300　
                  {account ? (
                    <>
                      公开发布将署名 <b>{account}</b>
                      ，所有人可阅读并在弹幕中看到。请勿写入个人隐私。
                    </>
                  ) : (
                    "登录后可署名发布。也可以只保存在这台设备上。"
                  )}
                </small>
                <div className="storyRow">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => write(false)}
                  >
                    返回
                  </button>
                  <button disabled={pending || !text.trim()}>仅存本机</button>
                  {account && (
                    <button
                      type="button"
                      className="primaryStory"
                      disabled={pending || !text.trim()}
                      onClick={(e) => {
                        if (e.currentTarget.form?.reportValidity())
                          void changePublic("publish");
                      }}
                    >
                      署名发布
                    </button>
                  )}
                </div>
              </form>
            ) : (
              <>
                <div className="storyRow">
                  <button
                    className="primaryStory"
                    disabled={pending}
                    onClick={() => {
                      write(true);
                      tell("");
                      warn("");
                    }}
                  >
                    <PenLine size={16} />
                    写个故事
                  </button>
                  {!tour && (
                    <button
                      disabled={!published.length && !campusVoices(id).length}
                      onClick={() => {
                        modal.current?.close();

                        window.dispatchEvent(new Event("story-play"));
                      }}
                    >
                      <Play size={16} />
                      播放弹幕
                    </button>
                  )}
                </div>
                <small className="storyPrivacy">
                  {published.length
                    ? "弹幕展示署名发布的故事。"
                    : campusVoices(id).length
                      ? "校园角色讲述的是创作故事，欢迎留下你的真实回忆。"
                      : "在这里写下第一段回忆。"}{" "}
                  本机私藏不会公开。
                </small>
                {status && <p role="status">{status}</p>}
                {!items.length && <p>这里还没有故事。你第一次来是什么时候？</p>}
                {items.map((s, j) => (
                  <section className="memory" key={j}>
                    <div>
                      <span>
                        {s.year && s.year + " 年 · "}
                        {s.author ? (
                          <>
                            <b className="publicName">{s.author}</b>
                            {s.character
                              ? " · 校园角色"
                              : s.owned
                                ? " · 我的发布"
                                : ""}
                          </>
                        ) : (
                          "本机私藏"
                        )}
                      </span>
                      {(!s.author || !!s.owned) &&
                        (remove === j ? (
                          <button
                            disabled={pending}
                            onClick={() =>
                              s.id
                                ? changePublic("remove", s)
                                : save(mine.filter((x) => x !== s))
                            }
                          >
                            确认删除
                          </button>
                        ) : (
                          <button
                            disabled={pending}
                            aria-label="删除故事"
                            onClick={() => ask(j)}
                          >
                            <Trash2 size={15} />
                          </button>
                        ))}
                    </div>
                    <p>{s.text}</p>
                    {!s.author && account && (
                      <button
                        type="button"
                        className="shareDraft"
                        disabled={pending}
                        onClick={() => {
                          edit(s.text);
                          date(s.year);
                          ask(-1);
                          tell("");
                          warn("");
                          write(true);
                        }}
                      >
                        复制到发布草稿
                      </button>
                    )}
                  </section>
                ))}
              </>
            )}
            {error && <p role="alert">{error}</p>}
          </dialog>
        </>,
        document.body,
      )}
    </>
  );
}
