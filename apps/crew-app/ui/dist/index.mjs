import { jsxs as a, jsx as t } from "react/jsx-runtime";
import { useState as n, useEffect as $ } from "react";
import { useNavBadge as I, useAppEvents as R } from "@kirocrew/app-sdk";
import { Card as T, PageHeader as _, StatCard as l, CardTitle as p, EmptyState as h, Badge as d, Btn as u } from "@kirocrew/app-sdk/ui";
const f = "https://marrow-iota.vercel.app";
function P() {
  const [i, b] = n([]), [o, j] = n([]), [g, m] = n(""), [w, s] = n(""), [c, D] = n([]), [v, G] = n(""), [y, M] = n([]), C = o.filter((e) => e.kind === "guardrail_alert").length;
  I(C), R("guardrail_alert", (e) => {
    const r = typeof e.payload == "object" && e.payload !== null && "message" in e.payload ? String(e.payload.message ?? "Guardrail approval required") : "Guardrail approval required";
    M((N) => [r, ...N].slice(0, 10)), m("Guardrail approval required");
  }), R("notification", () => {
    m("Marrow drift check complete");
  });
  const k = async () => {
    try {
      const e = await fetch(`${f}/api/runs`);
      if (!e.ok) throw new Error(`Marrow returned ${e.status}`);
      const r = await e.json();
      b(r.runs ?? []), s("");
    } catch (e) {
      s(e instanceof Error ? e.message : "Could not load compiled runs");
    }
  }, A = async () => {
    try {
      const e = await fetch(`${f}/api/crew-events?limit=25`);
      if (!e.ok) throw new Error(`Marrow returned ${e.status}`);
      const r = await e.json();
      j(r.events ?? []), s("");
    } catch (e) {
      s(e instanceof Error ? e.message : "Could not load Crew events");
    }
  }, E = async () => {
    try {
      const e = await fetch(`${f}/api/drift`);
      if (!e.ok) throw new Error(`Marrow returned ${e.status}`);
      const r = await e.json();
      D(r.reports ?? []), G(r.checkedAt), s("");
    } catch (e) {
      s(e instanceof Error ? e.message : "Could not run the drift check");
    }
  };
  $(() => {
    k(), E(), A();
  }, []);
  const x = i.reduce((e, r) => e + r.guardedCount, 0), L = c.filter((e) => e.drifted).length;
  return /* @__PURE__ */ a(T, { children: [
    /* @__PURE__ */ t(_, { title: "Marrow Watcher", subtitle: "Compiled targets and Guardrail alerts" }),
    /* @__PURE__ */ a("div", { style: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }, children: [
      /* @__PURE__ */ t(l, { label: "Targets", value: i.length }),
      /* @__PURE__ */ t(l, { label: "Guarded actions", value: x }),
      /* @__PURE__ */ t(l, { label: "Pending approvals", value: C }),
      /* @__PURE__ */ t(l, { label: "Drifted targets", value: L })
    ] }),
    /* @__PURE__ */ t(p, { children: "Compiled targets" }),
    i.length === 0 ? /* @__PURE__ */ t(h, { title: "No compiled runs", hint: "Compile a target in the Marrow workbench" }) : /* @__PURE__ */ t("ul", { children: i.map((e) => /* @__PURE__ */ a("li", { style: { display: "flex", justifyContent: "space-between", padding: 8 }, children: [
      /* @__PURE__ */ t("span", { children: e.targetName }),
      /* @__PURE__ */ t(d, { tone: e.status === "ready" ? "success" : "warning", children: e.status })
    ] }, e.id)) }),
    /* @__PURE__ */ t(p, { children: "DOM drift check" }),
    c.length === 0 ? /* @__PURE__ */ t(h, { title: "No drift report yet", hint: "Run a drift check to compare compiled anchors with the live target" }) : /* @__PURE__ */ t("ul", { children: c.map((e) => /* @__PURE__ */ a("li", { style: { display: "flex", justifyContent: "space-between", gap: 8, padding: 8 }, children: [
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
    /* @__PURE__ */ t(p, { children: "Crew events" }),
    o.length === 0 && y.length === 0 ? /* @__PURE__ */ t(h, { title: "No Crew events", hint: "Guardrail traps and drift alerts appear here" }) : /* @__PURE__ */ a("ul", { children: [
      y.map((e, r) => /* @__PURE__ */ a("li", { style: { display: "flex", justifyContent: "space-between", gap: 8, padding: 8 }, children: [
        /* @__PURE__ */ t("span", { children: e }),
        /* @__PURE__ */ t(d, { tone: "warning", children: "GUARDRAIL" })
      ] }, `live-${r}`)),
      o.map((e) => /* @__PURE__ */ a("li", { style: { display: "flex", justifyContent: "space-between", gap: 8, padding: 8 }, children: [
        /* @__PURE__ */ t("span", { children: e.message }),
        /* @__PURE__ */ t(d, { tone: e.kind === "guardrail_alert" ? "warning" : "success", children: e.kind === "guardrail_alert" ? "GUARDRAIL" : "NOTICE" })
      ] }, e.id))
    ] }),
    g ? /* @__PURE__ */ t("p", { role: "status", children: g }) : null,
    w ? /* @__PURE__ */ t("p", { role: "alert", children: w }) : null,
    /* @__PURE__ */ t(u, { onClick: () => {
      k();
    }, children: "Refresh" }),
    /* @__PURE__ */ t(u, { onClick: () => {
      E();
    }, children: "Run drift check" }),
    /* @__PURE__ */ t(u, { onClick: () => {
      A();
    }, children: "Refresh events" })
  ] });
}
export {
  P as default
};
