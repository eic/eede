/*
 * Datatypes
 */
import { supportedEDM4hepTypes } from "../../model/datatypes.js";

export function getSupportedEDM4hepTypes(schemaVersion) {
  if (typeof schemaVersion === "undefined") {
    return supportedEDM4hepTypes[getCurrentSchemaVersion()];
  }

  return supportedEDM4hepTypes[schemaVersion];
}

let currentSchemaVersion = null;

export function setCurrentSchemaVersion(schemaVersion) {
  currentSchemaVersion = schemaVersion;
}

export function getCurrentSchemaVersion() {
  return currentSchemaVersion;
}

export function schemaWithLinks() {
  if (currentSchemaVersion === null) {
    return false;
  }

  if (currentSchemaVersion === "old") {
    return false;
  }
  if (currentSchemaVersion == 1) {
    return false;
  }

  return true;
}

/*
 * File
 */
const fileData = {
  json: null,
  name: null,
  root: null, // podio ROOT file (see loaders/rootFile.js); events are read on demand
};

export function setFileName(fileName) {
  fileData.name = fileName;
}

export function getFileName() {
  return fileData.name;
}

export function setFileData(jsonData) {
  fileData.json = jsonData;
  fileData.root = null;

  const eventNumbers = Object.keys(fileData.json)
    .map((eventKey) => parseInt(eventKey.replace("Event ", ""))) // i.e. "Event 4"
    .sort((a, b) => a - b);

  if (eventNumbers.length === 0) {
    return {
      err: true,
      mgs: "ERROR: No events found in the provided EDM4hep JSON file!",
    };
  }

  setEventNumbers(eventNumbers);

  return { err: false };
}

export function getFileData() {
  return fileData.json;
}

// A podio ROOT file: events 0..entries-1, converted when first shown.
export function setRootFileData(rootFile) {
  if (rootFile.entries === 0) {
    return {
      err: true,
      msg: "ERROR: No events found in the provided ROOT file!",
    };
  }
  fileData.root = rootFile;
  fileData.json = {};
  setEventNumbers([...Array(rootFile.entries).keys()]);
  return { err: false };
}

export function getRootFile() {
  return fileData.root;
}

// The http(s) URL the file was opened from (null for a local file): what
// a link to the current view needs
let fileUrl = null;

export function setFileUrl(url) {
  fileUrl = url;
}

export function getFileUrl() {
  return fileUrl;
}

// Names of the only collections to read and show (deep link "collections"
// parameter), or null for all
let shownCollections = null;

export function setShownCollections(names) {
  shownCollections = names;
}

export function getShownCollections() {
  return shownCollections;
}

/*
 * Event
 */
export const eventCollection = {}; // store all events info (gradually store data for each event)

let eventNumbers = null;

export function getEventNumbers() {
  return eventNumbers;
}

export function setEventNumbers(numbers) {
  eventNumbers = numbers;
}

export function getEventIndex(eventNumber) {
  return eventNumbers.findIndex((elem) => elem === parseInt(eventNumber));
}

let currentEventIndex = 0;

export function setCurrentEventIndex(index) {
  currentEventIndex = parseInt(index);
}

export function getCurrentEventIndex() {
  return currentEventIndex;
}

export function getCurrentEventNumber() {
  return eventNumbers[currentEventIndex];
}

export function getCurrentEventName() {
  return `Event ${getCurrentEventNumber()}`;
}

/*
 * Visual Objects
 */
export const currentVisObjects = {}; // store data (objects) for current event number

export function getCurrentVisObjects() {
  return currentVisObjects;
}

/*
 * View
 */
const scrollPositions = {};

let currentView = null;

export function setCurrentView(viewName) {
  currentView = viewName;
}

export function getCurrentView() {
  return currentView;
}

function getViewScrollIndex() {
  return `${getCurrentEventIndex()}-${getCurrentView()}`;
}

export function saveCurrentScrollPosition(position) {
  const scrollIndex = getViewScrollIndex();

  if (position === undefined) {
    return;
  }

  if (position === null) {
    return;
  }

  scrollPositions[scrollIndex] = {
    x: position.x,
    y: position.y,
  };
}

export function getSavedScrollPosition() {
  const scrollIndex = getViewScrollIndex();
  return scrollPositions[scrollIndex];
}

export function clearScrollPositions() {
  Object.keys(scrollPositions).forEach((key) => {
    delete scrollPositions[key];
  });
}

/*
 * Clearings
 */
export function clearAllEventData() {
  currentSchemaVersion = null;
  eventNumbers = null;
  currentEventIndex = 0;
  currentView = null;
  fileUrl = null;
  shownCollections = null;

  Object.keys(eventCollection).forEach((key) => {
    delete eventCollection[key];
  });

  clearScrollPositions();
}
