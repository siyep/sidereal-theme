import { assign, Catalog } from "./catalog";
import { useState } from "react";
import { ds, useFeed, Empty, Routes, Bars, Expiry } from "./common";
import { Lens } from "./sky";
import type {
  HistoryRange,
  NetworkQualityRange,
  ServiceRange,
  RouteValue,
  ThemeConfig,
  NodeHandle,
} from "./dstatus-theme";
type Props = {
  route: RouteValue;
  cfg: ThemeConfig;
  night: boolean;
  eco: boolean;
};
function Chart({
  values,
  label,
}: {
  values: (number | null)[];
  label: string;
}) {
  const max = values.reduce<number>((m, v) => Math.max(m, v ?? 0), 1);
  return (
    <figure>
      <figcaption>{label}</figcaption>
      <svg
        viewBox="0 0 800 80"
        preserveAspectRatio="none"
        width="100%"
        height="80"
        role="img"
        aria-label={label}
      >
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          vectorEffect="non-scaling-stroke"
          d={values
            .map((v, i) =>
              v == null
                ? ""
                : (values[i - 1] == null ? "M" : "L") +
                  (800 * i) / Math.max(1, values.length - 1) +
                  " " +
                  (78 - (v * 75) / max),
            )
            .join(" ")}
        />
      </svg>
    </figure>
  );
}
function Pick<T extends string>({
  options,
  value,
  set,
}: {
  options: T[];
  value: T;
  set: (v: T) => void;
}) {
  return (
    <div className="pair">
      {options.map((o) => (
        <button key={o} aria-pressed={o === value} onClick={() => set(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}
function History({ handle }: { handle: NodeHandle }) {
  const [range, set] = useState<HistoryRange>("24h");
  const store = handle.history(range, "speed"),
    r = useFeed(store);
  return (
    <section className="history">
      <h2>吞吐记录</h2>
      <Pick
        value={range}
        set={set}
        options={["10min", "1h", "24h", "7d", "30d"]}
      />
      {r.data ? (
        <>
          <Chart values={r.data.inSpeed ?? []} label="↓ 下行" />
          <Chart values={r.data.outSpeed ?? []} label="↑ 上行" />
        </>
      ) : (
        <Empty r={r} refresh={() => store.refresh()} />
      )}
    </section>
  );
}
function Region({ handle }: { handle: NodeHandle }) {
  const r = useFeed(handle.ipInfo),
    v = r.data?.location;
  return v ? (
    <section>
      {[v.countryName, v.region, v.city].filter(Boolean).join(" / ") ||
        "位置未知"}
    </section>
  ) : (
    <Empty r={r} refresh={() => handle.ipInfo.refresh()} />
  );
}
function NodePage({ cfg, route, night, eco }: Props) {
  const sid = route.params.sid!,
    handle = ds.node(sid),
    r = useFeed(handle.view),
    net = useFeed(handle.network).data,
    n = r.data;
  const tabs = cfg.nodePage.tabs.filter(
      (t) => t.visible && t.availability === "ok",
    ),
    tab = route.params.tab || "overview";
  if (!n) return <Empty r={r} refresh={() => handle.view.refresh()} />;
  const target = assign(n, ds.nodes.get().data?.list);
  return (
    <>
      <section className="summary">
        <Lens kind={target} night={night} eco={eco || !n.online} />
        <div>
          <h2>{n.name}</h2>
          <Catalog target={target} />
          <br />
          {n.os.platform} · {n.cpu.model} <Expiry node={n} cfg={cfg} />
          <Bars node={n} />
        </div>
      </section>
      <div className="tabs">
        {tabs.map((t) => (
          <a
            key={t.id}
            aria-current={t.id === tab ? "page" : undefined}
            href={ds.router.href("node", { sid, tab: t.id })}
          >
            {t.label}
          </a>
        ))}
      </div>
      {!tabs.some((t) => t.id === tab) ? (
        <p>未开放此页签</p>
      ) : tab === "overview" ? (
        <History handle={handle} />
      ) : tab === "ip-info" ? (
        <Region handle={handle} />
      ) : tab === "network-quality" ? (
        <section>
          <Routes net={net ?? undefined} loss />
          {net?.isps?.map((isp) => (
            <Chart
              key={isp.code}
              label={isp.isp + " · 24h 延迟 (ms)"}
              values={isp.trend24h.map((v) => v.latencyMs)}
            />
          ))}
        </section>
      ) : (
        <p>
          路由监测 ·{" "}
          {ds.experimental?.routeMonitor(sid).availability || "暂不可用"}
        </p>
      )}
    </>
  );
}
function Network() {
  const [range, set] = useState<NetworkQualityRange>("24h");
  const store = ds.networkQuality.board(range),
    r = useFeed(store),
    data = r.data;
  return (
    <section>
      <small>02　/　SIGNAL MAP</small>
      <h1>网络质量</h1>
      <Pick
        value={range}
        set={set}
        options={["1h", "6h", "24h", "7d", "30d"]}
      />
      {data?.nodes.length ? (
        <>
          <Strip cells={data.fleetTrend} />
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>探针目标</th>
                  {data.targets.map((t) => (
                    <th key={t.id}>{t.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.nodes.map((n) => (
                  <tr key={n.sid}>
                    <th>
                      <a href={ds.router.href("node", { sid: n.sid })}>
                        {n.name}
                      </a>
                    </th>
                    {data.targets.map((t) => {
                      const v = n.readings[t.id];
                      return (
                        <td key={t.id}>
                          {v?.state === "unresponsive"
                            ? "无响应"
                            : ds.format.latency(v?.latencyMs).text}
                          <small>{ds.format.loss(v?.lossPct).text}</small>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <Empty r={r} refresh={() => store.refresh()} />
      )}
    </section>
  );
}
function Strip({ cells }: { cells: { state: string }[] }) {
  return (
    <div className="strip">
      {cells.map((v, i) => (
        <i key={i} className={v.state} title={v.state} />
      ))}
    </div>
  );
}
const states = {
  operational: "运行正常",
  degraded: "性能下降",
  outage: "服务中断",
  unknown: "待上报",
};
function Service({ id }: { id: string }) {
  const [range, set] = useState<ServiceRange>("24h");
  const store = ds.serviceStatus.service(id).history(range),
    r = useFeed(store),
    s = r.data;
  return (
    <section>
      <a href={ds.router.href("service-status")}>← 服务状态</a>
      <h1>{s?.service.name}</h1>
      <Pick value={range} set={set} options={["24h", "7d", "90d"]} />
      {s ? (
        <>
          <Strip cells={s.history} />
          <Chart values={s.latencySeries.latencyMs} label="响应时间 (ms)" />
          {s.incidents.map((e, i) => (
            <p key={i}>
              {ds.format.dateTime(e.startedAt).text} ·{" "}
              {e.resolvedAt ? ds.format.duration(e.duration).text : "尚未恢复"}
            </p>
          ))}
        </>
      ) : (
        <Empty r={r} refresh={() => store.refresh()} />
      )}
    </section>
  );
}
function Services() {
  const store = ds.serviceStatus.overview,
    r = useFeed(store);
  return (
    <>
      <small>03　/　SERVICE LOG</small>
      <h1>服务状态</h1>
      <div className="grid">
        {r.data?.services.length ? (
          r.data.services.map((s) => (
            <a
              key={s.key}
              href={ds.router.href("service-status", { key: s.key })}
            >
              <section>
                <div className="line">
                  <strong>{s.name}</strong>
                  {states[s.state]}
                </div>
                <Strip cells={s.history} />
                {s.description} · {ds.format.percent(s.availabilityPct).text}
              </section>
            </a>
          ))
        ) : (
          <Empty r={r} refresh={() => store.refresh()} />
        )}
      </div>
    </>
  );
}
export default function Records(p: Props) {
  const { page, params } = p.route;
  if (page === "node") return <NodePage {...p} />;
  if (page === "network-quality") return <Network />;
  return params.key ? <Service id={params.key} /> : <Services />;
}
