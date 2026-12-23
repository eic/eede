// Draws the content of boxes (title, lines, image) when they come into
// view. Text is the costly part of drawing a box: drawing it for every box
// of a view with thousands of objects (the MC particles of a DIS event) took
// seconds, for boxes mostly off screen.

import { getApp, getContainer } from "../../state/pixi-state.js";

// Boxes within this many screens around the visible area are drawn, so that
// panning finds them drawn
const MARGIN = 1;
// Below this zoom text is unreadable: boxes stay empty
const MIN_SCALE = 0.25;
// Boxes drawn per frame, to keep panning and zooming smooth
const PER_FRAME = 40;

let shown = null; // the objects of the view shown
let checked = null; // viewport state of the last complete check
let ticking = false;

/** Draws the content of the boxes of objects as they come into view. */
export function drawContentInView(objects) {
  shown = objects;
  checked = null;
  if (!ticking) {
    getApp().ticker.add(drawVisible);
    ticking = true;
  }
  drawVisible();
}

function drawVisible() {
  const viewport = getContainer();
  if (shown === null || !viewport || viewport.destroyed) return;
  const state = `${viewport.x} ${viewport.y} ${viewport.scale.x} ${viewport.screenWidth} ${viewport.screenHeight}`;
  if (state === checked) return;
  if (viewport.scale.x < MIN_SCALE) {
    checked = state;
    return;
  }

  const bounds = viewport.getVisibleBounds();
  const x0 = bounds.x - MARGIN * bounds.width;
  const x1 = bounds.x + (1 + MARGIN) * bounds.width;
  const y0 = bounds.y - MARGIN * bounds.height;
  const y1 = bounds.y + (1 + MARGIN) * bounds.height;
  let drawn = 0;
  for (const { collection } of Object.values(shown.datatypes)) {
    for (const object of collection) {
      if (object.contentDrawn !== false) continue;
      const box = object.renderedBox;
      if (
        box.x + box.width < x0 ||
        box.x > x1 ||
        box.y + box.height < y0 ||
        box.y > y1
      ) {
        continue;
      }
      if (drawn === PER_FRAME) return; // the rest next frame
      object.draw();
      drawn++;
    }
  }
  checked = state;
}
