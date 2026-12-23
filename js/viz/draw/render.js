import { getApp, createContainer } from "../../state/pixi-state.js";
import { drawContentInView } from "./lazy.js";

export async function renderObjects(objects) {
  const app = getApp();
  app.stage.removeChildren();
  createContainer(app, objects);

  const datatypes = objects.datatypes;
  const associations = objects.associations;

  // boxes now, their content when they come into view
  for (const { collection } of Object.values(datatypes)) {
    for (const object of collection) object.drawBox();
  }
  drawContentInView(objects);

  for (const { oneToMany, oneToOne } of Object.values(datatypes)) {
    for (const links of Object.values(oneToMany)) {
      for (const link of links) {
        link.draw();
      }
    }

    for (const links of Object.values(oneToOne)) {
      for (const link of links) {
        link.draw();
      }
    }
  }

  for (const collection of Object.values(associations)) {
    for (const association of collection) {
      association.draw();
    }
  }
}
