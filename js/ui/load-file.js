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
  setFileUrl,
} from "../state/globals.js";

// Utils
import { warningMsg, errorMsg } from "../lib/utils/messages.js";

// Loaders
import { openRootFile } from "../loaders/rootFile.js";
import { hideWelcomeModal } from "./modals/welcome.js";
import { examples } from "./examples.js";
import { noResponseReason } from "../lib/utils/cors-extension.js";
import { applyDeepLink, readDeepLink } from "./deep-link.js";

// Visualization code
import { possibleViews } from "../viz/views/viewsDictionary.js";

// UI logic
import {
  hideInputModalCloseButton,
  showInputModalCloseButton,
  clearInputModal,
  showInputModal,
  clearEventAndViewSelectors,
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

// Files are read asynchronously, and the user can pick or enter another one
// meanwhile: only the file asked for last is shown. Each load takes a number;
// a load that is no longer the latest changes nothing.
let latestFileLoad = 0;

// A new file is being opened: the previous one's event and view selectors go
// (the entered URL stays).
function startFileLoad() {
  clearEventAndViewSelectors();
  return ++latestFileLoad;
}

// podio ROOT file (TTree or RNTuple), a picked File or an http(s) URL: only
// its metadata is read here, the events when they are shown. A URL is read
// with HTTP range requests; its server must allow them (and CORS).
async function loadRootFile(source, name, load) {
  let rootFile;
  try {
    rootFile = await openRootFile(source);
  } catch (error) {
    const problem = await httpProblem(source);
    if (load === latestFileLoad) {
      errorMsg(
        `Could not read the ROOT file: ${problem?.reason ?? error.message}`,
        problem?.link,
      );
    }
    return false;
  }
  if (load !== latestFileLoad) return false;
  const ret = setRootFileData(rootFile);
  if (ret.err === true) {
    errorMsg(ret.msg);
    return false;
  }
  showEventAndViewSelectors(name);
  return true;
}

// For a URL that failed to read: { reason, link } if the HTTP status or no
// (readable) response was the problem. JSROOT's own message does not say.
async function httpProblem(source) {
  if (typeof source !== "string") return undefined;
  try {
    const response = await fetch(source, { method: "HEAD" });
    if (!response.ok) {
      return {
        reason: `${source}: HTTP ${response.status} ${response.statusText}`,
      };
    }
  } catch {
    const { reason, link } = noResponseReason(source);
    return { reason: `${source}: ${reason}`, link };
  }
  return undefined;
}

function setJsonData(json, name, load) {
  if (load !== latestFileLoad) return false;
  const ret = setFileData(json);
  if (ret.err === true) {
    errorMsg(ret.msg);
    return false;
  }
  showEventAndViewSelectors(name);
  return true;
}

async function loadJsonUrl(url, name, load) {
  let json;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`);
    }
    json = await response.json();
  } catch (error) {
    if (load === latestFileLoad) {
      const problem =
        error instanceof TypeError && error.message.includes("fetch")
          ? noResponseReason(url)
          : undefined;
      errorMsg(
        `Could not read the JSON file: ${problem?.reason ?? error.message}`,
        problem?.link,
      );
    }
    return false;
  }
  return setJsonData(json, name, load);
}

// The file name in a URL's path, decoded if it is valid percent-encoding
function urlFileName(url) {
  const last = url.pathname.split("/").pop();
  try {
    return decodeURIComponent(last) || url.href;
  } catch {
    return last || url.href;
  }
}

// An http(s) URL of a ROOT or EDM4hep JSON file, told apart by the extension
// of its path. Returns whether the file was loaded.
export async function loadUrl(text) {
  let url;
  try {
    url = new URL(text, document.baseURI);
  } catch {
    errorMsg(`Not a URL: ${text}`);
    return false;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    errorMsg(
      `Only http(s) URLs can be opened, not ${url.protocol} (XRootD: use the server's https endpoint)`,
    );
    return false;
  }
  hideInputModalCloseButton();
  clearAllEventData();
  const load = startFileLoad();
  const name = urlFileName(url);
  const loaded = url.pathname.endsWith(".root")
    ? await loadRootFile(url.href, name, load)
    : await loadJsonUrl(url.href, name, load);
  if (loaded) setFileUrl(url.href);
  return loaded;
}

function loadJsonFile(file, load) {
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
    setJsonData(json, file.name, load);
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
    // a new file: nothing of the previous one or of a link stays
    clearAllEventData();
    const load = startFileLoad();
    if (file.name.endsWith(".root")) {
      loadRootFile(file, file.name, load);
    } else {
      loadJsonFile(file, load);
    }
  });

document
  .getElementById("input-modal-url-button")
  .addEventListener("click", () => {
    const text = document.getElementById("input-modal-url-input").value.trim();
    if (text !== "") loadUrl(text);
  });

document
  .getElementById("input-modal-url-input")
  .addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    document.getElementById("input-modal-url-button").click();
  });

const exampleSelect = document.getElementById("input-modal-example-select");
for (const { label, url } of examples) {
  exampleSelect.add(new Option(label, url));
}
exampleSelect.addEventListener("change", () => {
  const url = exampleSelect.value;
  if (url === "") return;
  document.getElementById("input-modal-url-input").value = url;
  loadUrl(url);
});

// Deep link: index.html?file=<url>[&event=..][&view=..][&collections=..]
// opens that file, and shows that event and view (deep-link.js). Run once
// all modules are loaded: the view is shown by start-visualization.js.
const deepLink = readDeepLink(window.location.search);
if (deepLink.file) {
  document.addEventListener("DOMContentLoaded", async () => {
    hideWelcomeModal();
    showInputModal();
    document.getElementById("input-modal-url-input").value = deepLink.file;
    if (await loadUrl(deepLink.file)) applyDeepLink(deepLink);
  });
}

document.getElementById("change-file").addEventListener("click", () => {
  latestFileLoad++; // a file still being read is no longer wanted
  clearInputModal();
  showInputModalCloseButton();
  clearAllEventData();
  showInputModal();
});
