// Links to a file, event and view:
//   index.html?file=<url>&event=<number>&view=<view>&collections=<a,b>
// - file: http(s) URL of a podio ROOT or EDM4hep JSON file (URL-encoded)
// - event: event number, as in "Event 0" (default: the first)
// - view: a view's name, or its short form: lower case, words joined by
//   "-" (e.g. reconstructed-particle-tree)
// - collections: only these collections are read and shown (default: all
//   that the views use)
// While a file opened from a URL is shown, the address bar holds the link
// to the current event and view.

import {
  getCurrentEventNumber,
  getCurrentView,
  getEventIndex,
  getEventNumbers,
  getFileData,
  getFileUrl,
  getRootFile,
  getShownCollections,
  setCurrentView,
  setShownCollections,
} from "../state/globals.js";
import { warningMsg } from "../lib/utils/messages.js";
import { possibleViews } from "../viz/views/viewsDictionary.js";

const parameters = ["file", "event", "view", "collections"];

/** Short form of a view name: "Track - MC Particle" -> "track-mc-particle" */
export function viewSlug(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** The view a "view" parameter names (full name or short form), or undefined. */
export function viewNamed(text) {
  return Object.keys(possibleViews).find(
    (name) => name === text || viewSlug(name) === viewSlug(text),
  );
}

/** The deep link parameters of a query string; absent ones are undefined. */
export function readDeepLink(search) {
  const query = new URLSearchParams(search);
  const collections = query.get("collections");
  return {
    file: query.get("file") || undefined,
    event: query.get("event") ?? undefined,
    view: query.get("view") || undefined,
    collections: collections
      ? collections
          .split(",")
          .map((name) => name.trim())
          .filter((name) => name !== "")
      : undefined,
  };
}

/** The query string for a file URL, event, view and collections. */
export function deepLinkQuery({ file, event, view, collections }) {
  const query = new URLSearchParams();
  query.set("file", file);
  if (event !== undefined) query.set("event", `${event}`);
  if (view !== undefined) query.set("view", viewSlug(view));
  if (collections?.length) query.set("collections", collections.join(","));
  // keep "/" and ":" readable in the file URL and "," between collections
  return query.toString().replace(/%2F/g, "/").replace(/%3A/gi, ":");
}

// Names of the collections in the file, for the "collections" parameter
function fileCollections() {
  const rootFile = getRootFile();
  if (rootFile !== null) {
    return rootFile.file.collections("events").map((c) => c.name);
  }
  const names = new Set();
  for (const event of Object.values(getFileData() ?? {})) {
    for (const [name, value] of Object.entries(event)) {
      if (value?.collType) names.add(name);
    }
  }
  return [...names];
}

/**
 * After the linked file is loaded: selects the collections, event and view
 * of the link and shows them. Returns false (after a warning) if the view
 * is not shown, which leaves the event and view selectors open: when part
 * of the link is wrong (the warning stays readable; Visualize shows the
 * rest).
 */
export function applyDeepLink({ event, view, collections }) {
  let complete = true;
  if (collections !== undefined) {
    const available = new Set(fileCollections());
    const missing = collections.filter((name) => !available.has(name));
    if (missing.length > 0) {
      warningMsg(`Not in the file: ${missing.join(", ")}`);
      complete = false;
    }
    const shown = collections.filter((name) => available.has(name));
    if (shown.length === 0) return false;
    setShownCollections(shown);
  }

  if (event !== undefined) {
    // the whole parameter is the number: not "1.5" or "1garbage"
    const index = /^-?\d+$/.test(event.trim()) ? getEventIndex(event) : -1;
    if (index < 0) {
      warningMsg(`No event ${event} in the file`);
      return false;
    }
    document.getElementById("event-number").selectedIndex = index;
  }

  if (view === undefined) return false;
  const name = viewNamed(view);
  if (name === undefined) {
    warningMsg(`No view "${view}"`);
    return false;
  }
  setCurrentView(name);
  for (const button of document.querySelectorAll(
    "#available-views .view-button",
  )) {
    button.style.backgroundColor =
      button.textContent === name ? "#c5c5c5" : "#f1f1f1";
  }
  if (!complete) return false;
  document.getElementById("visualize-button").click();
  return true;
}

/** Puts the link to what is shown in the address bar (no history entry). */
export function updateAddressBar() {
  const url = new URL(window.location.href);
  for (const name of parameters) url.searchParams.delete(name);
  const file = getFileUrl();
  let search = url.search;
  if (file !== null && getEventNumbers() !== null) {
    const query = deepLinkQuery({
      file,
      event: getCurrentEventNumber(),
      view: getCurrentView() ?? undefined,
      collections: getShownCollections() ?? undefined,
    });
    search = (search ? `${search}&` : "?") + query;
  }
  window.history.replaceState(
    window.history.state,
    "",
    `${url.pathname}${search}${url.hash}`,
  );
}
