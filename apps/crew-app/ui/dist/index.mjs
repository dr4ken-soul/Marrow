import { jsxs as r, jsx as t } from "react/jsx-runtime";
import { useState as a, useEffect as M } from "react";
import { useAppApi as P, useNotify as G, useNavBadge as S, useAppEvents as U } from "@kirocrew/app-sdk";
import { Card as _, PageHeader as F, StatCard as o, CardTitle as m, EmptyState as v, Badge as h, Btn as C } from "@kirocrew/app-sdk/ui";
const y = "/apps/marrow-watcher/api";
function J() {
  const p = P(), i = G(), [d, I] = a([]), [g, R] = a([]), [w, u] = a(""), [k, s] = a(""), [f, j] = a([]), [A, x] = a(""), [E, T] = a([]), N = g.filter((e) => e.kind === "guardrail_alert").length;
  S()(N), U("notification", () => {
    u("Marrow drift check complete"), i("Marrow drift check complete");
  });
  const $ = async () => {
    try {
      const e = await p.get(`${y}/runs`);
      I(e.runs ?? []), s("");
    } catch (e) {
      const n = e instanceof Error ? e.message : "Could not load compiled runs";
      s(n), i(`Could not load compiled runs: ${n}`);
    }
  }, b = async () => {
    try {
      const e = await p.get(`${y}/crew-events?limit=25`);
      R(e.events ?? []), s("");
    } catch (e) {
      const n = e instanceof Error ? e.message : "Could not load Crew events";
      s(n), i(`Could not load Crew events: ${n}`);
    }
  }, D = async () => {
    try {
      const e = await p.get(
        `${y}/crons/marrow-drift-check`
      );
      j(e.reports ?? []), x(e.checkedAt);
      const n = (e.reports ?? []).filter((c) => c.drifted);
      if (n.length > 0) {
        const c = n.map((l) => `${l.targetName}: ${l.missingAnchors.join(", ") || l.summary}`).join(" | ");
        T((l) => [c, ...l].slice(0, 10)), u(`UI drift detected in ${n.length} target(s)`), i(`UI drift detected: ${c}`);
      } else
        u("No UI drift detected");
      s("");
    } catch (e) {
      const n = e instanceof Error ? e.message : "Could not run the drift check";
      s(n), i(`Drift check failed: ${n}`);
    }
  };
  M(() => {
    $(), b(), D();
  }, []);
  const B = d.reduce((e, n) => e + n.guardedCount, 0), L = f.filter((e) => e.drifted).length;
  return /* @__PURE__ */ r(_, { children: [
    /* @__PURE__ */ t(F, { title: "Marrow Watcher", subtitle: "Compiled targets and Guardrail alerts" }),
    /* @__PURE__ */ r("div", { style: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }, children: [
      /* @__PURE__ */ t(o, { label: "Targets", value: d.length }),
      /* @__PURE__ */ t(o, { label: "Guarded actions", value: B }),
      /* @__PURE__ */ t(o, { label: "Pending approvals", value: N }),
      /* @__PURE__ */ t(o, { label: "Drifted targets", value: L })
    ] }),
    /* @__PURE__ */ t(m, { children: "Compiled targets" }),
    d.length === 0 ? /* @__PURE__ */ t(v, { title: "No compiled runs", hint: "Compile a target in the Marrow workbench" }) : /* @__PURE__ */ t("ul", { children: d.map((e) => /* @__PURE__ */ r("li", { style: { display: "flex", justifyContent: "space-between", padding: 8 }, children: [
      /* @__PURE__ */ t("span", { children: e.targetName }),
      /* @__PURE__ */ t(h, { tone: e.status === "ready" ? "success" : "warning", children: e.status })
    ] }, e.id)) }),
    /* @__PURE__ */ t(m, { children: "DOM drift check" }),
    f.length === 0 ? /* @__PURE__ */ t(v, { title: "No drift report yet", hint: "Run a drift check to compare compiled anchors with the live target" }) : /* @__PURE__ */ t("ul", { children: f.map((e) => /* @__PURE__ */ r("li", { style: { display: "flex", justifyContent: "space-between", gap: 8, padding: 8 }, children: [
      /* @__PURE__ */ r("span", { children: [
        e.targetName,
        " · ",
        e.missingAnchors.length,
        " missing"
      ] }),
      /* @__PURE__ */ t(h, { tone: e.drifted ? "warning" : "success", children: e.drifted ? "DRIFT" : "STABLE" })
    ] }, e.runId)) }),
    A ? /* @__PURE__ */ r("p", { role: "status", children: [
      "Last drift check ",
      A
    ] }) : null,
    /* @__PURE__ */ t(m, { children: "Crew events" }),
    g.length === 0 && E.length === 0 ? /* @__PURE__ */ t(v, { title: "No Crew events", hint: "Guardrail traps and drift alerts appear here" }) : /* @__PURE__ */ r("ul", { children: [
      E.map((e, n) => /* @__PURE__ */ r("li", { style: { display: "flex", justifyContent: "space-between", gap: 8, padding: 8 }, children: [
        /* @__PURE__ */ t("span", { children: e }),
        /* @__PURE__ */ t(h, { tone: "warning", children: "DRIFT" })
      ] }, `live-${n}`)),
      g.map((e) => /* @__PURE__ */ r("li", { style: { display: "flex", justifyContent: "space-between", gap: 8, padding: 8 }, children: [
        /* @__PURE__ */ t("span", { children: e.message }),
        /* @__PURE__ */ t(h, { tone: e.kind === "guardrail_alert" ? "warning" : "success", children: e.kind === "guardrail_alert" ? "GUARDRAIL" : "NOTICE" })
      ] }, e.id))
    ] }),
    w ? /* @__PURE__ */ t("p", { role: "status", children: w }) : null,
    k ? /* @__PURE__ */ t("p", { role: "alert", children: k }) : null,
    /* @__PURE__ */ t(C, { onClick: () => {
      $();
    }, children: "Refresh" }),
    /* @__PURE__ */ t(C, { onClick: () => {
      D();
    }, children: "Run drift check" }),
    /* @__PURE__ */ t(C, { onClick: () => {
      b();
    }, children: "Refresh events" })
  ] });
}
export {
  J as default
};
