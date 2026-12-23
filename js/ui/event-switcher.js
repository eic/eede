// Handles navigation between the different events

// Globals
import {
  getEventNumbers,
  getCurrentEventIndex,
  saveCurrentScrollPosition,
} from "../state/globals.js";
import { getViewportPosition } from "../state/pixi-state.js";

// Loader
import { loadEvent } from "../loaders/loadEvent.js";

// Utils
import { updateEventDisplay } from "../lib/utils/event-display.js";
import { showMessage } from "../lib/utils/messages.js";

// UI logic
import { activateView } from "./activate-view.js";

const previousEvent = document.getElementById("previous-event");
const nextEvent = document.getElementById("next-event");

export async function switchEvent(eventIndex) {
  saveCurrentScrollPosition(getViewportPosition());
  let current;
  try {
    current = await loadEvent(eventIndex);
  } catch (error) {
    // the current event stays shown
    showMessage(
      `Could not read event ${getEventNumbers()[eventIndex]}: ${error.message}`,
    );
    return;
  }
  // another event was asked for meanwhile
  if (!current) return;
  updateEventDisplay();

  await activateView();
}

previousEvent.addEventListener("click", () => {
  const currentEventIndex = getCurrentEventIndex();

  if (currentEventIndex <= 0) {
    return;
  }

  switchEvent(currentEventIndex - 1);
});

nextEvent.addEventListener("click", () => {
  const eventNumbers = getEventNumbers();
  const currentEventIndex = getCurrentEventIndex();

  if (currentEventIndex + 1 >= eventNumbers.length) {
    return;
  }

  switchEvent(currentEventIndex + 1);
});

document.getElementById("selected-event").addEventListener("click", () => {
  const eventSelectorMenu = document.getElementById("event-selector-menu");
  if (eventSelectorMenu.style.display === "flex") {
    eventSelectorMenu.style.display = "none";
  } else {
    eventSelectorMenu.style.display = "flex";
  }
});
