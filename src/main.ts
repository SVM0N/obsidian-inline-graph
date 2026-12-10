"use strict";

import { Plugin } from "obsidian";
import { parseGr } from "./graph/parser";
import { render } from "./graph/renderer";

class InlineGraphPlugin extends Plugin {
  static parseGr = parseGr;

  onload() {
    this.registerMarkdownCodeBlockProcessor("gr", (source, el) => {
      try {
        const { nodes, edges, height } = parseGr(source);
        window.requestAnimationFrame(() => render(el, nodes, edges, height));
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        el.createEl("pre", { text: "gr error: " + message });
      }
    });
  }
}

export default InlineGraphPlugin;
