import { useRef } from "react";
import type { NodeView } from "./dstatus-theme";

export type Kind = "s" | "e" | "c" | "n";
export interface Entry {
  id: string;
  alt: string;
  name: string;
  kpc: number;
  major: number;
  minor: number | null;
  pa: number | null;
  kind: Kind;
  style: string;
  shape: string;
}

export const kindLabel: Record<Kind, string> = {
  s: "旋涡星系",
  e: "椭圆星系",
  c: "星团",
  n: "星云",
};

const ST: Record<string, string> = {
  a: "倾斜旋涡盘",
  b: "舒展旋臂",
  c: "中央棒旋",
  d: "伴星系双臂",
  e: "侧向尘带盘",
  f: "偏心暗尘弧",
  g: "多臂絮状盘",
  h: "星暴内环",
  i: "椭圆·喷流",
  j: "巨椭圆星晕",
  k: "致密椭圆核",
  l: "椭圆·尘带",
  m: "球状星团",
  n: "疏散星团",
  o: "梯形星云",
  p: "创生尘柱",
  q: "超新星遗迹",
  r: "电离氢星云",
  t: "三裂星云",
  u: "双极星云",
  v: "电离光环",
};

// Stellarium DSO 3.23 & OpenNGC: 64 real deep-sky objects grouped by kind (s/e/c/n).
// Format: id|alt|name|kpc|major|minor|pa|styleCode
const GROUPS: [Kind, string][] = [
  [
    "s",
    `M31|224|仙女座星系|778|189.1|61.7|45|a
M33|598|三角座星系|835|68.7|41.6|50|b
M51|5194|涡状星系|7100|11.2|8.4|57|d
M104|4594|草帽星系|8980|8.7|3.5|87|e
M81|3031|波德星系|3630|26.9|14.1|157|a
M101|5457|风车星系|6400|28.8|26.9|42|b
M64|4826|黑眼星系|5300|10|5.4|115|f
M83|5236|南风车星系|4610|12.9|11.5|45|c
M63|5055|向日葵星系|8990|12.6|7.2|105|g
M74|628|幻影星系|9770|10.5|9.5|25|b
M106|4258|猎犬座旋涡星系|7580|18.6|7.2|150|a
M94|4736|猫眼旋涡星系|4590|11.2|9.1|115|h
M65|3623|狮子座三重星系A|11000|9.8|2.9|174|e
M66|3627|狮子座三重星系B|9590|9.1|4.2|173|c
M77|1068|鲸鱼座A星系|14400|7.1|6|70|h
M88|4501|后发座多臂星系|15200|6.9|3.7|140|g
M90|4569|室女座蓝移星系|16800|9.5|4.4|23|a
M95|3351|狮子座棒旋星系|10000|7.4|5|13|c
M96|3368|狮子座主星系|10400|7.6|5.2|155|a
M98|4192|后发座斜盘星系|13700|9.8|2.8|155|e
M99|4254|室女座风车星系|15100|5.4|4.7|68|b
M100|4321|镜面星系|16500|7.4|6.3|153|b
M108|3556|冲浪板星系|14000|8.7|2.2|80|e
M109|3992|大熊座棒旋星系|20600|7.6|4.7|68|c
NGC 253|C65|玉夫座星系|3500|27.5|6.8|52|e
NGC 1300|PGC 12412|波江座棒旋星系|18800|6.2|4.1|106|c
NGC 4565|C38|针状星系|11900|15.9|1.9|135|e
NGC 6946|C12|烟花星系|7720|11.5|9.8|62|g`,
  ],
  [
    "e",
    `M87|4486|室女座A星系|16400|7.2|6.8|153|i
M49|4472|室女座巨椭圆星系|17100|10.2|8.3|155|j
M60|4649|室女座椭圆星系|16500|7.4|6|105|d
M32|221|仙女座矮椭圆星系|763|8.7|6.5|170|k
M59|4621|室女座扁椭圆星系|14900|5.4|3.7|165|j
M84|4374|马卡良链西端星系|18400|6.5|5.6|135|j
M86|4406|马卡良链主星系|16800|8.9|5.8|125|j
M89|4552|室女座球形星系|15300|5.1|4.7|110|k
M105|3379|狮子座椭圆星系|10200|5.4|4.8|71|k
NGC 5128|C77|半人马座A星系|3800|25.7|20|35|l`,
  ],
  [
    "c",
    `M13|6205|武仙座大星团|7.7|16.5|||m
M45|Mel 22|昴星团|0.136|110|||n
M22|6656|人马座球状星团|3.2|32|||m
M44|2632|鬼星团|0.187|95|||n
M3|5272|猎犬座球状星团|10.4|18|||m
M5|5904|巨蛇座球状星团|7.5|23|||m
M15|7078|飞马座球状星团|10.4|18|||m
M2|7089|宝瓶座球状星团|11.5|16|||m
M4|6121|天蝎座球状星团|2.2|36|||m
M7|6475|托勒密星团|0.3|80|||n
M11|6705|野鸭星团|1.88|14|||n
M35|2168|双子座疏散星团|0.86|28|||n
M92|6341|武仙座古星团|8.2|14|||m
NGC 5139|C80|半人马座ω星团|5.2|36|||m`,
  ],
  [
    "n",
    `M42|1976|猎户座大星云|0.412|90|60||o
M16|6611|鹰状星云|2.146|120|25||p
M1|1952|蟹状星云|2|6|4|135|q
M8|6523|礁湖星云|1.25|90|40||r
M20|6514|三裂星云|1.6|28|28||t
M17|6618|欧米茄星云|1.5|20|15||r
M27|6853|哑铃星云|0.376|8|5.7|125|u
M57|6720|环状星云|0.787|1.5|1.2|60|v
M76|650|小哑铃星云|0.78|2.7|1.8|45|u
M97|3587|猫头鹰星云|0.62|3.4|3.3||v
NGC 7293|C63|螺旋星云|0.2|25|25||v
NGC 2237|C49|玫瑰星云|1.6|80|80||r`,
  ],
];

export const atlas: Record<string, Entry> = {};
export const ids: string[] = [];
for (const [kind, block] of GROUPS) {
  for (const line of block.split("\n")) {
    const [id, rawAlt, name, kpc, major, minor, pa, style] = line.split("|");
    atlas[id] = {
      id,
      alt: /^\d+$/.test(rawAlt) ? "NGC " + rawAlt : rawAlt,
      name,
      kpc: +kpc,
      major: +major,
      minor: minor ? +minor : null,
      pa: pa ? +pa : null,
      kind,
      style,
      shape: ST[style],
    };
    ids.push(id);
  }
}

export type Target = string;

export function distance(id: Target) {
  const ly = (atlas[id]?.kpc ?? 0) * 3261.56;
  return (
    "约" +
    (ly >= 10000
      ? Number((ly / 10000).toPrecision(3)) + "万"
      : Number(ly.toPrecision(3))) +
    "光年"
  );
}

const KEY = "catalog-map-v2",
  STEP = 17;
let mem: Record<string, string> | null = null;

function readSaved() {
  if (mem) return mem;
  const out: Record<string, string> = {};
  try {
    const raw =
      typeof window !== "undefined"
        ? window.DStatusTheme?.storage?.get<Record<string, string> | null>(KEY, null)
        : null;
    if (raw && typeof raw === "object")
      for (const [k, v] of Object.entries(raw)) if (atlas[v]) out[k] = v;
  } catch {}
  return (mem = out);
}

function writeSaved(map: Record<string, string>, active: Set<string>) {
  const next: Record<string, string> = {};
  for (const sid of active) if (map[sid]) next[sid] = map[sid];
  for (const [k, v] of Object.entries(map).reverse()) {
    if (Object.keys(next).length >= 128) break;
    if (!next[k] && atlas[v]) next[k] = v;
  }
  mem = next;
  try {
    if (typeof window !== "undefined") window.DStatusTheme?.storage?.set(KEY, next);
  } catch {}
}

const RBASE: Record<string, number> = {
  HK: 0, CN: 0, TW: 1, US: 2, MX: 3, JP: 38, SG: 52, MO: 53,
  DE: 28, NL: 29, GB: 4, UK: 4, CA: 5, FR: 30, KR: 39, AU: 54,
};

function pref(n: NodeView) {
  let h = 2166136261;
  const s = n.sid || n.name;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h >>>= 0;
  if (/中继|中转|relay|transit/i.test([n.name, ...n.groups.map((g) => g.name)].join(" ")))
    return 52 + (h % 12);
  const b = RBASE[n.region.code?.toUpperCase() || ""];
  return b != null ? (b + (h % 7) * 5) % ids.length : h % ids.length;
}

export function resolveAssignments(list: readonly NodeView[]): Map<string, Target> {
  const saved = readSaved(),
    out = new Map<string, Target>(),
    used = new Set<string>(),
    active = new Set(list.map((n) => n.sid)),
    pending: NodeView[] = [];
  let dirty = false;

  for (const n of [...list].sort((a, b) => a.sid.localeCompare(b.sid))) {
    const prev = saved[n.sid];
    if (prev && atlas[prev] && !used.has(prev)) {
      out.set(n.sid, prev);
      used.add(prev);
    } else pending.push(n);
  }

  const res = new Set(used);
  for (const [sid, code] of Object.entries(saved))
    if (!active.has(sid) && atlas[code]) res.add(code);

  const N = ids.length;
  for (const n of pending) {
    const st = pref(n);
    let pick = "";
    for (const set of [res, used]) {
      for (let i = 0; i < N; i++) {
        const c = ids[(st + i * STEP) % N];
        if (!set.has(c)) {
          pick = c;
          break;
        }
      }
      if (pick) break;
    }
    pick ||= ids[st];
    out.set(n.sid, pick);
    used.add(pick);
    res.add(pick);
    if (saved[n.sid] !== pick) {
      saved[n.sid] = pick;
      dirty = true;
    }
  }
  if (dirty) writeSaved(saved, active);
  return out;
}

export function assign(n: NodeView, list?: readonly NodeView[]): Target {
  if (list?.length) {
    const hit = resolveAssignments(list).get(n.sid);
    if (hit) return hit;
  }
  const saved = readSaved();
  return (saved[n.sid] && atlas[saved[n.sid]] && saved[n.sid]) || resolveAssignments([n]).get(n.sid) || ids[0];
}

export function Catalog({ target }: { target?: Target }) {
  const ref = useRef<HTMLDialogElement>(null),
    e = target ? atlas[target] : null;
  return (
    <>
      <button className="catalog" onClick={() => ref.current?.showModal()}>
        {e ? e.id + " · " + e.name + " · " + distance(e.id) : "银河系  /  64 座星图出处"} ↗
      </button>
      <dialog ref={ref} aria-label="巡天图录">
        <form method="dialog">
          <button>关闭</button>
          <h2>巡天图录（{target ? 1 : ids.length} 座）</h2>
        </form>
        <p>
          程序示意图，非实拍。收录 {ids.length} 座真实深空天体（旋涡 / 椭圆 / 星团 / 星云），稳定去重分配并配差异化动效；PA 为位置角，视轴以角分计。
        </p>
        {(target ? [target] : ids).map((id) => {
          const x = atlas[id];
          return (
            <article key={id}>
              <strong>
                {x.id} · {x.name}
              </strong>
              　{x.alt} · {kindLabel[x.kind]}
              <div>{x.shape}</div>
              <small>
                {distance(id)} · {x.kpc} kpc · {x.major}′
                {x.minor ? " × " + x.minor + "′" : ""}
                {x.pa ? " · PA " + x.pa + "°" : ""}
              </small>
            </article>
          );
        })}
        <p>
          数据来源：
          <a target="_blank" rel="noopener noreferrer" href="https://github.com/Stellarium/stellarium/blob/master/nebulae/default/catalog.txt">
            Stellarium DSO 3.23
          </a>
          ，
          <a target="_blank" rel="noopener noreferrer" href="https://github.com/mattiaverga/OpenNGC/blob/master/database_files/NGC.csv">
            OpenNGC
          </a>
          ；银河结构参考{" "}
          <a href="https://doi.org/10.3847/1538-4357/ab4a11" target="_blank" rel="noopener noreferrer">
            Reid 等（2019）
          </a>
          。
        </p>
      </dialog>
    </>
  );
}
