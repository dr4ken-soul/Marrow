import { jsxs as n, jsx as t } from "react/jsx-runtime";
import { useState as a, useEffect as v } from "react";
import { useNavBadge as w, useAppEvents as h } from "@kirocrew/app-sdk";
import { Card as C, PageHeader as y, StatCard as l, CardTitle as E, EmptyState as b, Badge as A, Btn as M } from "@kirocrew/app-sdk/ui";
const R = "https://marrow-iota.vercel.app";
function B() {
  const [r, g] = a([]), [o, m] = a(0), [i, d] = a(""), [p, c] = a("");
  w(o), h("guardrail_alert", () => {
    m((e) => e + 1), d("Guardrail approval required");
  }), h("notification", () => {
    d("Marrow drift check complete");
  });
  const u = async () => {
    try {
      const e = await fetch(`${R}/api/runs`);
      if (!e.ok) throw new Error(`Marrow returned ${e.status}`);
      const s = await e.json();
      g(s.runs ?? []), c("");
    } catch (e) {
      c(e instanceof Error ? e.message : "Could not load compiled runs");
    }
  };
  v(() => {
    u();
  }, []);
  const f = r.reduce((e, s) => e + s.guardedCount, 0);
  return /* @__PURE__ */ n(C, { children: [
    /* @__PURE__ */ t(y, { title: "Marrow Watcher", subtitle: "Compiled targets and Guardrail alerts" }),
    /* @__PURE__ */ n("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }, children: [
      /* @__PURE__ */ t(l, { label: "Targets", value: r.length }),
      /* @__PURE__ */ t(l, { label: "Guarded actions", value: f }),
      /* @__PURE__ */ t(l, { label: "Pending approvals", value: o })
    ] }),
    /* @__PURE__ */ t(E, { children: "Compiled targets" }),
    r.length === 0 ? /* @__PURE__ */ t(b, { title: "No compiled runs", hint: "Compile a target in the Marrow workbench" }) : /* @__PURE__ */ t("ul", { children: r.map((e) => /* @__PURE__ */ n("li", { style: { display: "flex", justifyContent: "space-between", padding: 8 }, children: [
      /* @__PURE__ */ t("span", { children: e.targetName }),
      /* @__PURE__ */ t(A, { tone: e.status === "ready" ? "success" : "warning", children: e.status })
    ] }, e.id)) }),
    i ? /* @__PURE__ */ t("p", { role: "status", children: i }) : null,
    p ? /* @__PURE__ */ t("p", { role: "alert", children: p }) : null,
    /* @__PURE__ */ t(M, { onClick: () => {
      u();
    }, children: "Refresh" })
  ] });
}
export {
  B as default
};
