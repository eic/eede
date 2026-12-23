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
  const eventNumber = getEventNumbers()[parseInt(eventIndex)];
  const eventKey = `Event ${eventNumber}`;
  if (getFileData()[eventKey] === undefined) {
    const shown = getShownCollections();
    const read =
      shown === null
        ? rootFile
        : {
            ...rootFile,
            collections: rootFile.collections.filter((name) =>
              shown.includes(name),
            ),
          };
    getFileData()[eventKey] = await readRootEvent(read, eventNumber);
  }
}

// The file's events, each with only the selected collections, if any
function shownFileData() {
  const shown = getShownCollections();
  if (shown === null) return getFileData();
  return Object.fromEntries(
    Object.entries(getFileData()).map(([eventKey, event]) => [
      eventKey,
      Object.fromEntries(
        Object.entries(event).filter(
          ([name, value]) => shown.includes(name) || !value?.collType,
        ),
      ),
    ]),
  );
}

export async function loadEvent(eventIndex) {
  await readEventData(eventIndex);
  setCurrentEventIndex(eventIndex);

  const currentEventIndex = getCurrentEventIndex();

  if (eventCollection[currentEventIndex] === undefined) {
    // Retrieve an event by its index
    const objects = formatEventData(shownFileData(), getCurrentEventNumber());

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
}
