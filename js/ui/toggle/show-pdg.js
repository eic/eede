const toggleImage = (object, newText) => {
  object.textToRender = newText;
  // a box drawn later (draw/lazy.js) shows textToRender then; a drawn one
  // replaces its image, also if that is still being rendered, and also out
  // of view (it shows it when scrolled to)
  if (object.contentDrawn) object.drawImage();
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
