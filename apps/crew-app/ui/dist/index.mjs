import { jsxs as a, jsx as t } from "react/jsx-runtime";
import { useState as n, useEffect as T } from "react";
import { useAppApi as _, useNotify as S, useNavBadge as q, useAppEvents as b } from "@kirocrew/app-sdk";
import { Card as B, PageHeader as O, StatCard as o, CardTitle as u, EmptyState as h, Badge as d, Btn as f } from "@kirocrew/app-sdk/ui";
const g = "https://marrow-iota.vercel.app";
function H() {
  const $ = _(), i = S(), [l, j] = n([]), [c, D] = n([]), [m, w] = n(""), [y, s] = n(""), [p, G] = n([]), [v, M] = n(""), [C, N] = n([]), k = c.filter((e) => e.kind === "guardrail_alert").length;
  q(k), b("guardrail_alert", (e) => {
    const r = typeof e.payload == "object" && e.payload !== null && "message" in e.payload ? String(e.payload.message ?? "Guardrail approval required") : "Guardrail approval required";
    N((I) => [r, ...I].slice(0, 10)), w("Guardrail approval required"), i.notify(`Guardrail approval required: ${r}`);
  }), b("notification", () => {
    w("Marrow drift check complete"), i.notify("Marrow drift check complete");
  });
  const A = async () => {
    try {
      const e = await fetch(`${g}/api/runs`);
      if (!e.ok) throw new Error(`Marrow returned ${e.status}`);
      const r = await e.json();
      j(r.runs ?? []), s("");
    } catch (e) {
      const r = e instanceof Error ? e.message : "Could not load compiled runs";
      s(r), i.notify(`Could not load compiled runs: ${r}`);
    }
  }, E = async () => {
    try {
      const e = await fetch(`${g}/api/crew-events?limit=25`);
      if (!e.ok) throw new Error(`Marrow returned ${e.status}`);
      const r = await e.json();
      D(r.events ?? []), s("");
    } catch (e) {
      const r = e instanceof Error ? e.message : "Could not load Crew events";
      s(r), i.notify(`Could not load Crew events: ${r}`);
    }
  }, R = async () => {
    try {
      let e;
      try {
        e = await $.get("/api/crons/marrow-drift-check");
      } catch {
        const r = await fetch(`${g}/api/drift`);
        if (!r.ok) throw new Error(`Marrow returned ${r.status}`);
        e = await r.json();
      }
      G(e.reports ?? []), M(e.checkedAt), s("");
    } catch (e) {
      const r = e instanceof Error ? e.message : "Could not run the drift check";
      s(r), i.notify(`Drift check failed: ${r}`);
    }
  };
  T(() => {
    A(), R(), E();
  }, []);
  const x = l.reduce((e, r) => e + r.guardedCount, 0), L = p.filter((e) => e.drifted).length;
  return /* @__PURE__ */ a(B, { children: [
    /* @__PURE__ */ t(O, { title: "Marrow Watcher", subtitle: "Compiled targets and Guardrail alerts" }),
    /* @__PURE__ */ a("div", { style: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }, children: [
      /* @__PURE__ */ t(o, { label: "Targets", value: l.length }),
      /* @__PURE__ */ t(o, { label: "Guarded actions", value: x }),
      /* @__PURE__ */ t(o, { label: "Pending approvals", value: k }),
      /* @__PURE__ */ t(o, { label: "Drifted targets", value: L })
    ] }),
    /* @__PURE__ */ t(u, { children: "Compiled targets" }),
    l.length === 0 ? /* @__PURE__ */ t(h, { title: "No compiled runs", hint: "Compile a target in the Marrow workbench" }) : /* @__PURE__ */ t("ul", { children: l.map((e) => /* @__PURE__ */ a("li", { style: { display: "flex", justifyContent: "space-between", padding: 8 }, children: [
      /* @__PURE__ */ t("span", { children: e.targetName }),
      /* @__PURE__ */ t(d, { tone: e.status === "ready" ? "success" : "warning", children: e.status })
    ] }, e.id)) }),
    /* @__PURE__ */ t(u, { children: "DOM drift check" }),
    p.length === 0 ? /* @__PURE__ */ t(h, { title: "No drift report yet", hint: "Run a drift check to compare compiled anchors with the live target" }) : /* @__PURE__ */ t("ul", { children: p.map((e) => /* @__PURE__ */ a("li", { style: { display: "flex", justifyContent: "space-between", gap: 8, padding: 8 }, children: [
      /* @__PURE__ */ a("span", { children: [
        e.targetName,
        " · ",
        e.missingAnchors.length,
        " missing"
      ] }),
      /* @__PURE__ */ t(d, { tone: e.drifted ? "warning" : "success", children: e.drifted ? "DRIFT" : "STABLE" })
    ] }, e.runId)) }),
    v ? /* @__PURE__ */ a("p", { role: "status", children: [
      "Last drift check ",
      v
    ] }) : null,
    /* @__PURE__ */ t(u, { children: "Crew events" }),
    c.length === 0 && C.length === 0 ? /* @__PURE__ */ t(h, { title: "No Crew events", hint: "Guardrail traps and drift alerts appear here" }) : /* @__PURE__ */ a("ul", { children: [
      C.map((e, r) => /* @__PURE__ */ a("li", { style: { display: "flex", justifyContent: "space-between", gap: 8, padding: 8 }, children: [
        /* @__PURE__ */ t("span", { children: e }),
        /* @__PURE__ */ t(d, { tone: "warning", children: "GUARDRAIL" })
      ] }, `live-${r}`)),
      c.map((e) => /* @__PURE__ */ a("li", { style: { display: "flex", justifyContent: "space-between", gap: 8, padding: 8 }, children: [
        /* @__PURE__ */ t("span", { children: e.message }),
        /* @__PURE__ */ t(d, { tone: e.kind === "guardrail_alert" ? "warning" : "success", children: e.kind === "guardrail_alert" ? "GUARDRAIL" : "NOTICE" })
      ] }, e.id))
    ] }),
    m ? /* @__PURE__ */ t("p", { role: "status", children: m }) : null,
    y ? /* @__PURE__ */ t("p", { role: "alert", children: y }) : null,
    /* @__PURE__ */ t(f, { onClick: () => {
      A();
    }, children: "Refresh" }),
    /* @__PURE__ */ t(f, { onClick: () => {
      R();
    }, children: "Run drift check" }),
    /* @__PURE__ */ t(f, { onClick: () => {
      E();
    }, children: "Refresh events" })
  ] });
}
export {
  H as default
};
