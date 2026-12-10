"use strict";

const { Plugin } = require("obsidian");
const { parseGr } = require("./graph/parser");
const { render } = require("./graph/renderer");

class InlineGraphPlugin extends Plugin {
  onload() {
    this.registerMarkdownCodeBlockProcessor("gr", (source, el) => {
      try {
        const { nodes, edges, height } = parseGr(source);
        window.requestAnimationFrame(() => render(el, nodes, edges, height));
      } catch (e) {
        el.createEl("pre", { text: "gr error: " + e.message });
      }
    });
  }
}

module.exports = InlineGraphPlugin;
module.exports.parseGr = parseGr;
