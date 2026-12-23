import { buildBox, addBox } from "../draw/box.js";
import { showParticleDetails } from "../draw/details.js";
import { addTitleToBox } from "../draw/font.js";
import { dragStart } from "../draw/drag.js";
import { Rectangle } from "pixi.js";

export class EDMObject {
  constructor() {
    this.x = NaN;
    this.y = NaN;
    this.index = NaN;
    this.collectionId = NaN;
    this.lineWidth = 1;
    this.radius = 8;
  }

  // The box alone, positioned and interactive: cheap, so it is done for
  // every object of a view. Its content is drawn by draw() when the box
  // first comes into view (draw/lazy.js): text is costly, and a view can
  // hold thousands of boxes.
  drawBox() {
    const box = buildBox(this);
    this.renderedBox = box;
    this.contentDrawn = false;
    box.zIndex = 1;
    box.interactiveChildren = false;
    addBox(box);
    box.position.set(this.x, this.y);

    box.cursor = "pointer";
    box.eventMode = "static";
    box.on("pointerdown", dragStart, this);
    box.cullable = true;
    box.cullArea = new Rectangle(box.x, box.y, box.width, box.height);

    showParticleDetails(this);
    return box;
  }

  // The box's content: its title here, the rest in each item's draw()
  async draw() {
    const box = this.renderedBox;
    this.contentDrawn = true;
    const nextY = addTitleToBox(this.titleName, box);
    return [box, nextY];
  }

  objectModalLines() {
    const collectionName = "Collection: " + this.collectionName;
    return [collectionName];
  }
}
