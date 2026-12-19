import { useMemo, useSyncExternalStore } from "react";
import type {
  Store,
  Resource,
  NodeView,
  NetworkView,
  ThemeConfig,
} from "./dstatus-theme";
export const ds = window.DStatusTheme;
export function useFeed<T>(store: Store<T>, batch = false) {
  const cache = useMemo(() => {
    let value = store.get();
    return {
      get: () => value,
      on: (notify: () => void) => {
        let timer = 0,
          latest = value;
        function flush() {
          clearTimeout(timer);
          timer = 0;
          value = latest;
          notify();
        }
        const off = store.subscribe((next) => {
          latest = next;
          // Only coalesce high-frequency home metrics while idle, never configuration or auth.
          if (
            batch &&
            document.documentElement.hasAttribute("data-rest") &&
            next &&
            typeof next === "object" &&
            "availability" in next &&
            next.availability === "ok" &&
            !("error" in next && next.error) &&
            value &&
            typeof value === "object" &&
            "data" in value &&
            value.data
          ) {
            if (!timer) timer = window.setTimeout(flush, 10000);
          } else flush();
        });
        if (batch) window.addEventListener("sidereal-wake", flush);
        return () => {
          clearTimeout(timer);
          off();
          window.removeEventListener("sidereal-wake", flush);
        };
      },
    };
  }, [store, batch]);
  return useSyncExternalStore(cache.on, cache.get);
}
export function Empty({
  r,
  refresh,
}: {
  r: Resource<unknown>;
  refresh: () => unknown;
}) {
  const denied = r.availability !== "ok";
  return (
    <p className="notice" role="status">
      {denied
        ? "当前不可访问"
        : r.error
          ? "数据暂不可用"
          : r.phase === "loading"
            ? "接收观测数据…"
            : "暂无观测数据"}{" "}
      {!denied && r.phase !== "loading" && (
        <button onClick={() => void refresh()}>重新读取</button>
      )}
    </p>
  );
}
export function Bars({ node }: { node: NodeView }) {
  return (
    <div className="bars">
      {[node.cpu.usage, node.memory?.usage, node.disk?.usage].map((v, i) => (
        <div key={i}>
          <small>{["CPU", "RAM", "DISK"][i]}</small>
          <i style={{ backgroundSize: 100 / (i ? 12 : 16) + "% 100%" }}>
            <b
              className={(v || 0) > 90 ? "bad" : i === 1 ? "gold" : ""}
              style={{
                clipPath:
                  "inset(0 " +
                  (100 - Math.min(100, Math.max(0, v || 0))) +
                  "% 0 0)",
              }}
            />
          </i>
          {ds.format.percent(v, 0).text}
        </div>
      ))}
    </div>
  );
}
export function Routes({
  net,
  loss = false,
}: {
  net?: NetworkView;
  loss?: boolean;
}) {
  return (
    <div className="routes">
      {net?.isps?.map((v) => (
        <span
          key={v.code}
          title={[
            v.route?.label,
            v.route?.source,
            ds.format.loss(v.lossPct).text,
            v.state,
          ].join(" · ")}
        >
          {v.isp}{" "}
          <b
            className={
              v.unresponsive ? "bad" : v.state === "fresh" ? "" : "gold"
            }
          >
            {v.unresponsive ? "无响应" : ds.format.latency(v.latencyMs).text}
          </b>
          {loss && " / " + ds.format.loss(v.lossPct).text}
        </span>
      ))}
    </div>
  );
}
export function Expiry({ node, cfg }: { node: NodeView; cfg: ThemeConfig }) {
  const e = node.expiry,
    d = e.daysLeft;
  if (
    !cfg.home.fields.expireTime ||
    cfg.themeSettings?.expiry === false ||
    (d == null && e.state !== "expired")
  )
    return null;
  const level =
    e.state === "expired" || e.state === "today" || (d ?? 99) <= 3
      ? "bad"
      : (d ?? 99) <= 7
        ? "amber"
        : (d ?? 99) <= 14
          ? "gold"
          : "";
  return (
    <small className={level} title={ds.format.expiry(e, "date").text}>
      {level ? "◷ " : ""}
      {ds.format.expiry(e).text}
    </small>
  );
}
