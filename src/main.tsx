import {
  resolveAssignments,
  Catalog,
  atlas,
  distance,
  type Target,
} from "./catalog";
import {
  Component,
  memo,
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import { ds, useFeed, Bars, Routes, Expiry, Empty } from "./common";
import { Field, Lens, Firmament } from "./sky";
import type {
  ThemeConfig,
  NodeView,
  NetworkView,
  RouteValue,
} from "./dstatus-theme";
import "./style.css";

type Props = { cfg: ThemeConfig; night: boolean; eco: boolean };
const paths = [
  "M3 10 12 3l9 7v11H3Z M9 21v-7h6v7",
  "M2 12h5l3-9 4 18 3-9h5",
  "M12 2 21 6v6q0 6-9 10Q3 18 3 12V6Z M8 12l3 3 5-6",
  "M4 19 19 4M7 4h12v12",
  "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  "M3 5h18M3 12h18M3 19h18",
  "M21 3C8 3 3 6 4 14c1 7 14 9 17-11ZM2 22 15 9",
  "M4 9a7 7 0 1 0 14 0A7 7 0 0 0 4 9M16 14l6 6",
];
function Icon({ n }: { n: number }) {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={paths[n]} />
    </svg>
  );
}
function Tile({
  node: n,
  no,
  target: k,
  net,
  cfg,
  night,
  eco,
}: Props & { node: NodeView; no: number; target: Target; net?: NetworkView }) {
  const e = atlas[k],
    f = ds.format,
    h = cfg.home;
  return (
    <a
      className={"tile " + (n.online ? "" : "offline")}
      href={
        n.detailAvailability === "ok"
          ? ds.router.href("node", { sid: n.sid })
          : undefined
      }
    >
      <div className="plate">
        <small>SD-{String(no).padStart(2, "0")}</small>
        <Lens kind={k} night={night} eco={eco || !n.online} />
        <div className="object">
          <b>{e.name}</b>
          <small>
            {e.id} · {distance(k)}
          </small>
        </div>
      </div>
      <div className="readout">
        <div className="line">
          <strong>{n.name}</strong>
          <em>{n.online ? "在线" : "离线"}</em>
        </div>
        <div className="line meta">
          <span>
            {[
              h.region.enabled && n.region.name,
              n.os.platform,
              n.protocol?.toUpperCase(),
            ]
              .filter(Boolean)
              .join("  /  ")}
          </span>
          <Expiry node={n} cfg={cfg} />
        </div>
        {h.fields.resourceValues && <Bars node={n} />}
        <div className="speeds">
          <span>↓ {f.speed(n.net.inSpeed).text}</span>
          <span>↑ {f.speed(n.net.outSpeed).text}</span>
          {h.fields.uptime && (
            <small>{f.uptime(n.uptime, { style: "home" }).text}</small>
          )}
        </div>
        {h.networkEnabled &&
          h.fields.latency &&
          (h.ispRouteEnabled !== false && net?.isps?.length ? (
            <Routes net={net} />
          ) : (
            <small>
              延迟 {f.latency(net?.latencyMs).text}{" "}
              {h.fields.packetLoss && f.loss(net?.lossPct).text}
            </small>
          ))}
      </div>
    </a>
  );
}
const Home = memo(function Home(p: Props) {
  const { cfg, night, eco } = p,
    h = cfg.home,
    opts = cfg.themeSettings;
  const nodes = useFeed(ds.nodes, true),
    network = useFeed(ds.network),
    ov = useFeed(ds.overview, true).data;
  const [filter, set] = useState(""),
    [online, only] = useState(false);
  const [selected, view] = useState(() =>
    ds.storage.get<boolean | null>("rows", null),
  );
  const panelView = useFeed(ds.preferences.homeView);
  const rows =
    selected ??
    (opts?.plates === "panel" ? panelView === "list" : opts?.plates === "rows");
  const items = nodes.data?.list || [],
    f = ds.format;
  const assignments = useMemo(() => resolveAssignments(items), [items]);
  const visible = items
    .map((n, i) => ({ n, i }))
    .filter(
      ({ n }) =>
        (!online || n.online) &&
        [n.name, n.region.name, ...n.groups.map((g) => g.name)]
          .join(" ")
          .toLowerCase()
          .includes(filter.trim().toLowerCase()),
    );
  if (h.offlineNodesLast)
    visible.sort((a, b) => Number(b.n.online) - Number(a.n.online));
  return (
    <>
      <section className="exposure">
        <Field
          eco={eco}
          night={night}
          rate={(ov?.speed.in || 0) + (ov?.speed.out || 0)}
          still={eco || opts?.meteors === false}
        />
        <div className="heading">
          <small>SIDEREAL　/　ALL-SKY SURVEY</small>
          <h1>星汉巡天</h1>
          <Catalog />
        </div>
        <div className="kpis">
          <div>
            在线节点
            <b>
              {ov?.online ?? "—"}
              <small> / {ov?.total ?? "—"}</small>
            </b>
          </div>
          {[ov?.speed.in, ov?.speed.out].map((v, i) => (
            <div key={i}>
              {i ? "↑ 上行" : "↓ 下行"}
              <b>
                {f.speed(v).num} <small>{f.speed(v).unit}</small>
              </b>
            </div>
          ))}
        </div>
      </section>
      {h.nodesEnabled && (
        <>
          <div className="tools">
            <h2>
              星系编目 <small>{visible.length}</small>
            </h2>
            <label>
              <Icon n={7} />
              <input
                type="search"
                aria-label="搜索节点"
                placeholder="节点、地区或分组"
                value={filter}
                onChange={(e) => set(e.target.value)}
              />
            </label>
            <button aria-pressed={online} onClick={() => only(!online)}>
              仅在线
            </button>
            <div className="pair">
              {["底片", "星表"].map((name, i) => (
                <button
                  key={name}
                  aria-label={name}
                  title={name}
                  aria-pressed={rows === !!i}
                  onClick={() => {
                    view(!!i);
                    ds.storage.set("rows", !!i);
                  }}
                >
                  <Icon n={4 + i} />
                </button>
              ))}
            </div>
          </div>
          {!items.length ? (
            <Empty r={nodes} refresh={() => ds.nodes.refresh()} />
          ) : !visible.length ? (
            <p>没有匹配的节点</p>
          ) : (
            <div className={rows ? "grid rows" : "grid"}>
              {visible.map(({ n, i }) => (
                <Tile
                  {...p}
                  key={n.sid}
                  node={n}
                  no={i + 1}
                  target={assignments.get(n.sid)!}
                  net={network.data?.[n.sid]}
                />
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
});
class Boundary extends Component<{ children: ReactNode; retry: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p role="alert">
        观测页加载失败　<button onClick={this.props.retry}>重试</button>
      </p>
    ) : (
      this.props.children
    );
  }
}
function Page({ route, ...props }: Props & { route: RouteValue }) {
  const [attempt, retry] = useState(0);
  // A new lazy component and distinct module URL bypass cached failures.
  const Detail = useMemo(
    () =>
      lazy(() =>
        attempt && import.meta.env.PROD
          ? import(
              /* @vite-ignore */ new URL(
                "./records.js?retry=" + attempt,
                import.meta.url,
              ).href
            )
          : import("./records"),
      ),
    [attempt],
  );
  return (
    <Boundary key={attempt} retry={() => retry((n) => n + 1)}>
      <Suspense fallback={<p role="status">正在展开观测记录…</p>}>
        {route.page === "home" ? (
          <Home {...props} />
        ) : (
          <Detail {...props} route={route} />
        )}
      </Suspense>
    </Boundary>
  );
}
function Connection() {
  const conn = useFeed(ds.connection);
  return (
    <em>
      {["offline", "reconnecting"].includes(conn.state) ? (
        "连接中断"
      ) : (
        <>
          <span>巡天中</span>
          <small>静息 · 10s</small>
        </>
      )}
    </em>
  );
}
function App() {
  const cfg = useFeed(ds.configuration).data ?? ds.config,
    route = useFeed(ds.router.route),
    mode = useFeed(ds.colorMode);
  const [override, set] = useState(() =>
    ds.storage.get<boolean | null>("eco", null),
  );
  const eco =
    override ??
    (cfg.themeSettings?.eco === true ||
      matchMedia("(prefers-reduced-motion:reduce)").matches);
  // Stop compositor work after inactivity; resume on interaction or tab return.
  useEffect(() => {
    const root = document.documentElement;
    let timer = 0,
      last = -2000;
    function wake() {
      if (document.hidden) {
        root.dataset.rest = "";
        return;
      }
      if (!root.hasAttribute("data-rest") && performance.now() - last < 1000)
        return;
      last = performance.now();
      if (root.hasAttribute("data-rest")) {
        delete root.dataset.rest;
        window.dispatchEvent(new Event("sidereal-wake"));
      }
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        root.dataset.rest = "";
      }, 45000);
    }
    const events = [
      "pointermove",
      "pointerdown",
      "keydown",
      "scroll",
      "visibilitychange",
    ];
    events.forEach((name) =>
      document.addEventListener(name, wake, { passive: true }),
    );
    wake();
    return () => {
      clearTimeout(timer);
      events.forEach((name) => document.removeEventListener(name, wake));
    };
  }, []);
  const solo = route.layout === "standalone",
    night = mode.mode === "dark";
  useLayoutEffect(() => {
    document.documentElement.dataset.sky = mode.mode;
  }, [mode.mode]);
  useLayoutEffect(() => {
    ds.ready();
  }, []);
  const { viewer, footer, branding } = cfg;
  return (
    <div
      className={
        (solo ? "solo " : "") +
        (cfg.themeSettings?.glass !== false && !eco ? "glass" : "")
      }
    >
      <Firmament eco={eco} meteors={cfg.themeSettings?.meteors!==false} />
      {!solo && (
        <nav>
          <a
            className="sigil"
            href={cfg.navigation.logoHref}
            aria-label="星汉巡天"
          >
            {cfg.site.logoUrl ? (
              <img width="30" src={cfg.site.logoUrl} />
            ) : (
              <svg
                width="36"
                height="36"
                viewBox="-18 -18 36 36"
                fill="none"
                stroke="currentColor"
                aria-hidden
              >
                <circle r="12" />
                <ellipse rx="17" ry="5" transform="rotate(-36)" />
                <path
                  fill="currentColor"
                  d="M0-10 2-2 7 0 2 2 0 10-2 2-7 0-2-2Z"
                />
                <circle cx="11" cy="-11" r="2" fill="currentColor" />
              </svg>
            )}
          </a>
          {cfg.navigation.items.map((item, i) => (
            <a
              key={item.id}
              href={item.href}
              target={item.newWindow ? "_blank" : undefined}
              rel="noopener"
              aria-current={
                new URL(item.href, location.href).pathname ===
                new URL(route.url, location.href).pathname
                  ? "page"
                  : undefined
              }
            >
              <Icon n={Math.min(3, i)} />
              {item.label}
            </a>
          ))}
          {viewer.canLogin && !viewer.signedIn && (
            <a href={viewer.loginHref} data-reload="">
              <Icon n={3} />
              登录
            </a>
          )}
        </nav>
      )}
      <main>
        <header>
          <strong>
            {solo ? (
              <a href={ds.router.href("service-status")}>
                {cfg.serviceStatus.siteName} 服务状态
              </a>
            ) : (
              cfg.site.name
            )}
          </strong>
          <Connection />
          <button
            aria-label="节能模式"
            title={override == null ? "切换节能模式" : "恢复站点默认"}
            aria-pressed={eco}
            onClick={() => {
              const next = override == null ? !eco : null;
              set(next);
              ds.storage.set("eco", next);
            }}
          >
            <Icon n={6} />
          </button>
          <div className="pair">
            {(["system", "dark", "light"] as const).map((value, i) => (
              <button
                key={value}
                aria-pressed={mode.preference === value}
                onClick={() => ds.colorMode.set(value)}
              >
                {["自动", "深色", "浅色"][i]}
              </button>
            ))}
          </div>
        </header>
        <div className="observations">
          {route.page !== "other" &&
          cfg.pages.includes(route.page) &&
          cfg.pageAccess[route.page]?.availability === "ok" ? (
            <Page
              key={new URL(route.url, location.href).pathname}
              route={route}
              cfg={cfg}
              eco={eco}
              night={night}
            />
          ) : (
            <p>此观测页暂不可用</p>
          )}
        </div>
        <footer>
          {!solo && footer.showFooter !== false && (
            <>
              {footer.customText}
              {footer.links.map((l) => (
                <a
                  key={l.url}
                  href={l.url}
                  target={l.newWindow ? "_blank" : undefined}
                  rel="noopener"
                >
                  {l.text}
                </a>
              ))}
              {footer.showGithub && footer.githubUrl && (
                <a href={footer.githubUrl}>GitHub</a>
              )}
              {footer.showVersion && cfg.site.version}
            </>
          )}
          {branding.showDStatusLink && (
            <a href={branding.href}>{branding.text || "DStatus"}</a>
          )}
        </footer>
      </main>
    </div>
  );
}
async function start() {
  await ds.init();
  const root = createRoot(document.getElementById("app")!);
  const draw = () => root.render(<App />);
  ds.router.start({
    home: draw,
    node: draw,
    "network-quality": draw,
    "service-status": draw,
    notFound: draw,
  });
}
start().catch(() => {
  document.getElementById("app")!.textContent = "初始化失败，请刷新页面。";
});
