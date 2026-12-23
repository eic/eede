// Messages are text, never HTML: they can hold names read from a file.
function inputMessage(color, prefix, msg) {
  const msgDiv = document.getElementById("input-message");
  msgDiv.classList.add("mb-20");
  msgDiv.style.color = color;
  const p = document.createElement("p");
  p.textContent = `${prefix}: ${msg}`;
  msgDiv.replaceChildren(p);
}

export function infoMsg(msg) {
  inputMessage("gray", "Info", msg);
}

export function warningMsg(msg) {
  inputMessage("orange", "Warning", msg);
}

export function errorMsg(msg) {
  inputMessage("red", "Error", msg);
}

export function emptyViewMessage() {
  const msgDiv = document.getElementById("information-message-modal");
  msgDiv.style.display = "flex";

  const msgText = document.getElementById("information-text");
  msgText.innerText = "This view has no elements";
}

export function hideEmptyViewMessage() {
  const msgDiv = document.getElementById("information-message-modal");
  msgDiv.style.display = "none";
}

export function showMessage(message) {
  const msgDiv = document.getElementById("information-message-modal");
  msgDiv.style.display = "flex";

  const msgText = document.getElementById("information-text");
  msgText.innerText = message;

  setTimeout(() => {
    msgDiv.style.display = "none";
  }, 2000);
}
