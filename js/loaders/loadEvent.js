import {
  setCurrentEventIndex,
  getCurrentEventIndex,
  getCurrentEventNumber,
  eventCollection,
  currentVisObjects,
  getFileData,
  getRootFile,
  getEventNumbers,
  getShownCollections,
} from "../state/globals.js";
import { readRootEvent } from "./rootFile.js";
import { formatEventData } from "./handleSchema.js";
import { objectTypes } from "../lib/constants/objectTypes.js";
import { copyObject } from "../lib/utils/copy.js";

// Events of a ROOT file are converted to EDM4hep JSON when first needed.
export async function readEventData(eventIndex) {
  const rootFile = getRootFile();
  if (rootFile === null) return;
  // the file read from, also if another file replaces it meanwhile
  const fileData = getFileData();
  const eventNumber = getEventNumbers()[parseInt(eventIndex)];
  const eventKey = `Event ${eventNumber}`;
  if (fileData[eventKey] === undefined) {
    // The collections a link selects (checked against the file) are read
    // as they are, also those eede doesn't read by default
    const shown = getShownCollections();
    const read =
      shown === null
        ? rootFile
        : { ...rootFile, collections: shown, edm4eic: false };
    fileData[eventKey] = await readRootEvent(read, eventNumber);
  }
}

// An event with only the collections a link selects, if any
function shownEvent(event) {
  const shown = getShownCollections();
  if (shown === null || event === undefined) return event;
  return Object.fromEntries(
    Object.entries(event).filter(
      ([name, value]) => shown.includes(name) || !value?.collType,
    ),
  );
}

// ROOT events are read asynchronously, and the user can ask for another
// event, or open another file, meanwhile: only the latest load is shown.
let latestLoad = 0;

/**
 * Makes event eventIndex the current one. Returns false, changing nothing,
 * if another event or file was asked for while it was read; throws if it
 * cannot be read.
 */
export async function loadEvent(eventIndex) {
  const load = ++latestLoad;
  const fileData = getFileData();
  await readEventData(eventIndex);
  if (load !== latestLoad || getFileData() !== fileData) return false;
  setCurrentEventIndex(eventIndex);

  const currentEventIndex = getCurrentEventIndex();

  if (eventCollection[currentEventIndex] === undefined) {
    // Retrieve an event by its index
    const eventKey = `Event ${getCurrentEventNumber()}`;
    const objects = formatEventData(
      { [eventKey]: shownEvent(getFileData()[eventKey]) },
      getCurrentEventNumber(),
      getRootFile()?.schema,
    );

    // Cache parsed data in eventCollection variable
    eventCollection[currentEventIndex] = objects;

    // Run setup based on schema version
    for (const datatype in eventCollection[currentEventIndex].datatypes) {
      const classType = objectTypes[datatype];
      const collection =
        eventCollection[currentEventIndex].datatypes[datatype].collection;
      classType.setup(collection);
    }
    copyObject(objects, currentVisObjects);
  } else {
    copyObject(eventCollection[currentEventIndex], currentVisObjects);
  }
  return true;
}
