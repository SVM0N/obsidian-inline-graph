"use strict";

import { Plugin } from "obsidian";
import {
  deserializeGraph,
  GrParser,
  parseGr,
  serializeGraph,
} from "./graph/parser";
import { render } from "./graph/renderer";

class InlineGraphPlugin extends Plugin {
  static parseGr = parseGr;
  static GrParser = GrParser;
  static serializeGraph = serializeGraph;
  static deserializeGraph = deserializeGraph;

  onload() {
    this.registerMarkdownCodeBlockProcessor("gr", (source, el) => {
      try {
        const graph = parseGr(source);
        window.requestAnimationFrame(() => render(el, graph));
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        el.createEl("pre", { text: "gr error: " + message });
      }
    });
  }
}

export default InlineGraphPlugin;
