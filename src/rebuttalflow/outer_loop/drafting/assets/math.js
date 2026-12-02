// Browser-native MathML needs no web fonts, styles from a CDN, or Node runtime.
function typeset(root) {
  for (const node of root.querySelectorAll(".rf-math:not([data-rendered])")) {
    const tex = node.textContent;
    try {
      if (tex.length > 8192) throw Error("Formula too long");
      katex.render(tex, node, {output:"mathml", displayMode:node.dataset.mode==="block",
        trust:false, throwOnError:true, strict:"error", maxExpand:300, maxSize:12});
      if (node.querySelector("merror")) throw Error("Unsupported formula");
    } catch (error) {
      node.textContent=tex; node.classList.add("math-error"); node.title=error.message;
    }
    node.dataset.rendered="true";
  }
}

// Keep a selected equation anchored to its TeX, not the browser's visual glyphs.
function selectedSource(root) {
  const s = getSelection();
  if (!root || !s?.rangeCount || s.isCollapsed ||
      !root.contains(s.anchorNode) || !root.contains(s.focusNode)) return "";
  const range = s.getRangeAt(0).cloneRange();
  const formula = n => (n.nodeType === 1 ? n : n.parentElement)?.closest(".rf-math");
  const first = formula(range.startContainer), last = formula(range.endContainer);
  if (first) range.setStartBefore(first);
  if (last) range.setEndAfter(last);
  const fragment = range.cloneContents();
  const nodes = fragment.querySelectorAll(".rf-math");
  for (const node of nodes) {
    node.replaceWith(node.querySelector('annotation[encoding="application/x-tex"]')?.textContent ?? node.textContent);
  }
  const text = nodes.length ? fragment.textContent : s.toString();
  return text.trim() ? text : "";
}
