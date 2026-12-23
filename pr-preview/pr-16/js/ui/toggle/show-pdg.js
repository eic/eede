import { removeImageFromBox } from "../../viz/draw/box.js";

const toggleImage = (object, newText) => {
  object.textToRender = newText;
  // a box drawn later (draw/lazy.js) shows textToRender then
  if (!object.contentDrawn || object.image === undefined) return;
  const renderedBox = object.renderedBox;
  removeImageFromBox(object.image, renderedBox);
  // also for boxes out of view: they show it when scrolled to
  object.drawImage(object.textToRender, object.imageY);
};

export const togglePDG = (objects) => {
  const collection = objects.datatypes["edm4hep::MCParticle"].collection;

  collection.map((object) => {
    toggleImage(object, object.name);
  });
};

export const toggleId = (objects) => {
  const collection = objects.datatypes["edm4hep::MCParticle"].collection;

  collection.map((object) => {
    toggleImage(object, object.PDG);
  });
};
