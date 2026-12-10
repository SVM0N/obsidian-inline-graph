"use strict";

// Smoke test for parseGr(), the only piece of main.js with no DOM
// dependency (see HANDOFF.md's Testing section). main.js still does
// `require('obsidian')` at module load time, so it can't be required
// as-is outside Obsidian; the real `obsidian` npm package doesn't help
// here either, since it ships only .d.ts type declarations and has no
// runtime .js entry point at all. Instead we stub the module resolution
// for the single 'obsidian' request while loading main.js.

const assert = require("node:assert");
const Module = require("node:module");

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "obsidian") {
    return { Plugin: class Plugin {} };
  }
  return originalLoad.call(this, request, parent, isMain);
};
const { default: PluginClass } = require("../main.js");
const { parseGr, GrParser, serializeGraph, deserializeGraph } = PluginClass;
Module._load = originalLoad;

const parser = new GrParser();

let failures = 0;
function check(name, fn) {
  try {
    fn();
    console.log(`ok - ${name}`);
  } catch (err) {
    failures++;
    console.error(`not ok - ${name}`);
    console.error(err);
  }
}

check(
  "full syntax: height directive, undirected + directed edges, metadata",
  () => {
    const graph = parser.parse(
      'height=480\na-b; b->c\n[\na:{name="Alpha",color="red",text="hi"}\n]',
    );
    assert.strictEqual(graph.height, 480);
    assert.strictEqual(graph.connections.length, 2);
    assert.strictEqual(graph.connections[0].edge.directed, false);
    assert.strictEqual(graph.connections[1].edge.directed, true);
    const a = graph.nodes.find((n) => n.id === "a");
    assert.strictEqual(a.name, "Alpha");
    assert.strictEqual(a.color, "red");
    assert.strictEqual(a.text, "hi");
    const b = graph.nodes.find((n) => n.id === "b");
    assert.strictEqual(b.name, "b"); // default: id used as name
    assert.strictEqual(graph.connections[0].source, a);
    assert.strictEqual(graph.connections[0].target, b);
  },
);

check("edges only, no metadata block, no height directive", () => {
  const graph = parser.parse("a-b; b-c");
  assert.strictEqual(graph.height, null);
  assert.strictEqual(graph.connections.length, 2);
  assert.strictEqual(graph.nodes.length, 3);
  graph.nodes.forEach((n) => {
    assert.strictEqual(n.name, n.id);
    assert.strictEqual(n.color, "");
    assert.strictEqual(n.text, "");
  });
});

check("id only present in metadata becomes a standalone node", () => {
  const graph = parser.parse('a-b [ c:{name="Solo"} ]');
  assert.strictEqual(graph.connections.length, 1);
  assert.strictEqual(graph.nodes.length, 3);
  const c = graph.nodes.find((n) => n.id === "c");
  assert.strictEqual(c.name, "Solo");
});

check("serialized graph restores shared node references", () => {
  const graph = deserializeGraph(serializeGraph(parser.parse("a-b; b-c")));
  assert.strictEqual(graph.connections[0].target, graph.connections[1].source);
});

check(
  "integration: parses a gr block into the expected serialized graph",
  () => {
    const input = `height=360
idea->research (2.5); research-write
[
  idea:{name="Idea",color="#ff0000",text="Starting point"}
  research:{name="Research",text="Gather evidence"}
  write:{name="Write"}
  appendix:{name="Appendix"}
]`;

    const output = serializeGraph(parser.parse(input));
    assert.deepStrictEqual(output, {
      nodes: [
        {
          id: "idea",
          name: "Idea",
          color: "#ff0000",
          text: "Starting point",
          metadata: { name: "Idea", color: "#ff0000", text: "Starting point" },
        },
        {
          id: "research",
          name: "Research",
          color: "",
          text: "Gather evidence",
          metadata: { name: "Research", text: "Gather evidence" },
        },
        {
          id: "write",
          name: "Write",
          color: "",
          text: "",
          metadata: { name: "Write" },
        },
        {
          id: "appendix",
          name: "Appendix",
          color: "",
          text: "",
          metadata: { name: "Appendix" },
        },
      ],
      connections: [
        {
          sourceId: "idea",
          edge: { directed: true, weight: 2.5, metadata: {} },
          targetId: "research",
        },
        {
          sourceId: "research",
          edge: { directed: false, weight: null, metadata: {} },
          targetId: "write",
        },
      ],
      height: 360,
    });
  },
);

check(
  "integration: accepts irregular spacing and semicolon-only separators",
  () => {
    const input =
      '  height=240\nalpha          -          beta(  3.25  ) ; beta     ->    gamma ; gamma-delta [ alpha:{name="Alpha"} ; beta:{color="blue"} ; gamma:{text="No line breaks"} ]';

    const graph = parser.parse(input);
    assert.strictEqual(graph.height, 240);
    assert.deepStrictEqual(
      graph.connections.map(({ source, edge, target }) => ({
        source: source.id,
        target: target.id,
        directed: edge.directed,
        weight: edge.weight,
      })),
      [
        { source: "alpha", target: "beta", directed: false, weight: 3.25 },
        { source: "beta", target: "gamma", directed: true, weight: null },
        { source: "gamma", target: "delta", directed: false, weight: null },
      ],
    );
    assert.deepStrictEqual(
      graph.nodes.map(({ id, name, color, text }) => ({
        id,
        name,
        color,
        text,
      })),
      [
        { id: "alpha", name: "Alpha", color: "", text: "" },
        { id: "beta", name: "beta", color: "blue", text: "" },
        { id: "gamma", name: "gamma", color: "", text: "No line breaks" },
        { id: "delta", name: "delta", color: "", text: "" },
      ],
    );
  },
);

check("throws when no nodes parse", () => {
  assert.throws(() => parser.parse("   "), /no nodes found/);
});

if (failures > 0) {
  console.error(`\n${failures} parseGr smoke test(s) failed`);
  process.exit(1);
} else {
  console.log("\nall parseGr smoke tests passed");
}
