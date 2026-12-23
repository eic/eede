// Handles loading of the input file: EDM4hep JSON or a podio ROOT file.

// Globals
import {
  clearAllEventData,
  setFileData,
  setRootFileData,
  setFileName,
  getEventNumbers,
  setCurrentEventIndex,
  setCurrentView,
} from "../state/globals.js";

// Utils
import { warningMsg, errorMsg } from "../lib/utils/messages.js";

// Loaders
import { openRootFile } from "../loaders/rootFile.js";

// Visualization code
import { possibleViews } from "../viz/views/viewsDictionary.js";

// UI logic
import {
  hideInputModalCloseButton,
  showInputModalCloseButton,
  clearInputModal,
  showInputModal,
} from "./modals/input.js";

// After a file is loaded: fill the event selector and offer the views.
function showEventAndViewSelectors(fileName) {
  setFileName(fileName);

  setCurrentEventIndex(0);

  const eventNumbers = getEventNumbers();
  const eventNumberSelector = document.getElementById("event-number");
  eventNumberSelector.replaceChildren();
  for (const [i, eventNumber] of eventNumbers.entries()) {
    const option = document.createElement("option");
    option.text = `Event ${eventNumber}`;
    eventNumberSelector.add(option, i);
  }
  eventNumberSelector.value = `Event ${eventNumbers[0]}`;
  document.getElementById("event-selector").style.display = "block";

  const availableViewsElem = document.getElementById("available-views");
  availableViewsElem.replaceChildren();
  const buttons = [];
  for (const viewName in possibleViews) {
    const button = document.createElement("button");
    button.appendChild(document.createTextNode(viewName));
    button.className = "view-button";
    button.onclick = (event) => {
      event.preventDefault();
      setCurrentView(viewName);
      for (const otherButton of buttons) {
        if (otherButton !== button) {
          otherButton.style.backgroundColor = "#f1f1f1";
        }
      }
      button.style.backgroundColor = "#c5c5c5";
    };
    buttons.push(button);
    availableViewsElem.appendChild(button);
  }
  document.getElementById("input-modal-view-selector").style.display =
    "initial";
}

// Files are read asynchronously, and the user can pick another one
// meanwhile: only the file picked last is shown.
let latestFileLoad = 0;

// podio ROOT file (TTree or RNTuple): only its metadata is read here, the
// events when they are shown.
async function loadRootFile(file) {
  const load = ++latestFileLoad;
  let rootFile;
  try {
    rootFile = await openRootFile(file);
  } catch (error) {
    if (load === latestFileLoad) {
      errorMsg(`Could not read the ROOT file: ${error.message}`);
    }
    return;
  }
  if (load !== latestFileLoad) return;
  const ret = setRootFileData(rootFile);
  if (ret.err === true) {
    errorMsg(ret.msg);
    return;
  }
  showEventAndViewSelectors(file.name);
}

function loadJsonFile(file) {
  const load = ++latestFileLoad;
  if (!file.name.endsWith("edm4hep.json")) {
    warningMsg("Provided file might not contain EDM4hep event data!");
  }

  if (!file.type.endsWith("/json")) {
    errorMsg("Provided file type is not JSON!");
    return;
  }

  const reader = new FileReader();
  reader.addEventListener("load", (event) => {
    if (load !== latestFileLoad) return;
    let json;
    try {
      json = JSON.parse(event.target.result);
    } catch (error) {
      errorMsg(`Could not read the JSON file: ${error.message}`);
      return;
    }
    let ret = setFileData(json);

    if (ret.err === true) {
      errorMsg(ret.msg);
      return;
    }

    showEventAndViewSelectors(file.name);
  });
  reader.readAsText(file);
}

document
  .getElementById("input-modal-file-input")
  .addEventListener("change", (event) => {
    hideInputModalCloseButton();

    const file = event.target.files[0];
    if (file === undefined) {
      return;
    }
    if (file.name.endsWith(".root")) {
      loadRootFile(file);
    } else {
      loadJsonFile(file);
    }
  });

document.getElementById("change-file").addEventListener("click", () => {
  latestFileLoad++; // a file still being read is no longer wanted
  clearInputModal();
  showInputModalCloseButton();
  clearAllEventData();
  showInputModal();
});
