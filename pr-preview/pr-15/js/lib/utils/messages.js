// Messages are text, never HTML: they can hold names read from a file, or
// a URL from a link (?file=...). An optional link ({ text, href }) is appended.
function inputMessage(color, prefix, msg, link) {
  const msgDiv = document.getElementById("input-message");
  msgDiv.classList.add("mb-20");
  msgDiv.style.color = color;
  const p = document.createElement("p");
  p.textContent = `${prefix}: ${msg}`;
  if (link !== undefined) {
    const a = document.createElement("a");
    a.href = link.href;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = link.text;
    p.append(" ", a);
  }
  msgDiv.replaceChildren(p);
}

export function infoMsg(msg, link) {
  inputMessage("gray", "Info", msg, link);
}

export function warningMsg(msg, link) {
  inputMessage("orange", "Warning", msg, link);
}

export function errorMsg(msg, link) {
  inputMessage("red", "Error", msg, link);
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
