const store = {};

// Cached as promises: boxes are drawn concurrently, and would otherwise all
// render the same text before the first result is stored.
export function textToSVG(id, text, maxWidth, maxHeight) {
  store[id] ??= renderSVG(text, maxWidth, maxHeight);
  return store[id];
}

async function renderSVG(text, maxWidth, maxHeight) {
  const mathjaxContainer = await MathJax.tex2svgPromise(
    `\\vphantom{\\overline{X}_{y}^{z}}${text}`,
    {}
  );
  const svg = mathjaxContainer.firstElementChild;

  const width = parseFloat(svg.getAttribute("width").replace("ex", ""));
  const height = parseFloat(svg.getAttribute("height").replace("ex", ""));

  const imageRatio = width / height;

  let finalHeight = maxHeight;
  let finalWidth = parseInt(finalHeight * imageRatio);

  if (finalWidth > maxWidth) {
    finalWidth = maxWidth;
    finalHeight = parseInt(finalWidth / imageRatio);
  }

  svg.setAttribute("width", `${finalWidth}px`);
  svg.setAttribute("height", `${finalHeight}px`);

  return (
    "data:image/svg+xml;base64," +
    btoa(
      '<?xml version="1.0" encoding="UTF-8" standalone="no" ?>\n' +
        svg.outerHTML
    )
  );
}
