import { createTheme, MantineProvider } from "@mantine/core";
import type { KnowledgeNode, KnowledgeTree } from "@reinss/core";
import { KnowledgeGraph, MarkdownNodeView } from "@reinss/ui";
import { useState } from "react";

const base = {
  updated: "2026-12-08",
  layer: null,
  boundary: false,
  code: null,
  linkCount: 1,
  backlinkCount: 1,
  guidance: [],
  source: "reins" as const,
};

const tree: KnowledgeTree = {
  template: null,
  hash: "demo",
  errors: [],
  guidance: [],
  components: [],
  edges: [
    { id: "e1", source: "components/billing", target: "product/refunds", rel: "explains" },
    { id: "e2", source: "decisions/ledger-first", target: "product/refunds", rel: "explains" },
    {
      id: "e3",
      source: "constraints/no-direct-payouts",
      target: "components/billing",
      rel: "constrains",
    },
    { id: "e5", source: "decisions/ledger-first", target: "components/billing", rel: "affects" },
  ],
  nodes: [
    {
      ...base,
      address: "product/refunds",
      id: "product-refunds",
      title: "Refunds",
      type: "spec",
      status: "accepted",
      tags: ["billing"],
      path: ".reins/knowledge/product/refunds.md",
      component: "product",
      backlinkCount: 2,
    },
    {
      ...base,
      address: "components/billing",
      id: "components-billing",
      title: "Billing",
      type: "spec",
      status: "accepted",
      tags: ["billing"],
      path: ".reins/knowledge/components/billing/billing.md",
      component: "components/billing",
      boundary: true,
      layer: "component",
      backlinkCount: 2,
    },
    {
      ...base,
      address: "decisions/ledger-first",
      id: "decisions-ledger-first",
      title: "Ledger first",
      type: "decision",
      status: "accepted",
      tags: ["billing", "money"],
      path: ".reins/knowledge/decisions/ledger-first.md",
      component: "decisions",
      backlinkCount: 1,
    },
    {
      ...base,
      address: "constraints/no-direct-payouts",
      id: "constraints-no-direct-payouts",
      title: "No direct payouts",
      type: "constraint",
      status: "accepted",
      tags: ["billing"],
      path: ".reins/knowledge/constraints/no-direct-payouts.md",
      component: "constraints",
      backlinkCount: 0,
    },
  ],
};

const bodies: Record<string, string> = {
  "product/refunds": `## What it is

A refund returns captured money to the customer who paid. It is a product promise, not a side effect of a failed charge.

## Rules

- A refund never exceeds the captured amount.
- Every refund has a reason the customer can read.
- The ledger records the refund before the payment provider is called.`,
  "components/billing": `## Owns

Charges, refunds, and the ledger entries that describe both.

## Does not own

Payouts to the merchant, tax remittance, or the checkout UI.

## Boundary

\`billing\` may import \`ledger\` and \`payments\`. It may not import \`checkout\` or \`admin\`.`,
  "decisions/ledger-first": `## Decision

Write the ledger entry before calling the payment provider.

## Why

A captured charge with no ledger entry is money the business cannot explain. The reverse, a ledger entry without a capture, reconciles cleanly on retry.

## Consequences

Refund code must be idempotent. A failed provider call leaves a pending entry that a worker resolves.`,
  "constraints/no-direct-payouts": `## Constraint

No code path may move money to a merchant account without a payout record.

The only writer of payout records is \`services/payouts\`. Billing calls it; it never writes the table itself.`,
};

const theme = createTheme({
  primaryColor: "blue",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
});

export default function EmbedDemo() {
  const [selected, setSelected] = useState("product/refunds");
  const node = tree.nodes.find((item) => item.address === selected) ?? tree.nodes[0];
  if (!node) return null;
  const body = bodies[node.address] ?? "";
  const active: KnowledgeNode = {
    ...node,
    body,
    links: [{ rel: "explains", node: "product/refunds" }],
    commits: [],
    frontmatter: { title: node.title },
  };

  return (
    <MantineProvider theme={theme} defaultColorScheme="dark">
      <div className="reins-root" style={{ background: "transparent", minHeight: 0 }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) minmax(0, 0.78fr)",
            gap: 12,
            background: "var(--bg-soft, #f5f5f7)",
            padding: 12,
            borderRadius: 20,
            minHeight: 500,
          }}
        >
          <div
            style={{
              height: 476,
              minWidth: 0,
              borderRadius: 14,
              overflow: "hidden",
              background: "var(--mantine-color-body)",
            }}
          >
            <KnowledgeGraph tree={tree} selected={selected} onSelect={setSelected} height="100%" />
          </div>
          <div
            style={{
              height: 476,
              minWidth: 0,
              overflow: "auto",
              background: "var(--mantine-color-body)",
              borderRadius: 14,
              padding: "14px 16px",
            }}
          >
            <MarkdownNodeView node={active} />
          </div>
        </div>
      </div>
    </MantineProvider>
  );
}
