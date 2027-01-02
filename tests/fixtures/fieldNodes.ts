import { styled } from "#reports";

export const fieldNodes = [
  {
    tag: "BL-1",
    label: "Title",
    fields: [
      {
        name: "sites",
        value: { items: ["a.ts:1", "b.ts"] },
        role: "reference",
      },
      {
        name: [styled("command", "--why"), " ", styled("muted", "text")],
        value: "reads `code` across a line too long for the terminal",
        role: "content",
        trailer: "repeatable",
      },
      {
        name: "hidden",
        value: "x",
        role: "content",
        audience: "machine",
      },
    ],
    children: [],
  },
  {
    tag: "BL-2",
    label: "Other",
    fields: [
      {
        name: "want",
        value: "y",
        role: "content",
      },
    ],
    children: [],
  },
] as const;
