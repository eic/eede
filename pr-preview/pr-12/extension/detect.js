// Tells eede that this extension is installed, and which file servers it
// covers: sets <html data-eede-cors='{"version":..,"hosts":[..]}'> on eede's
// pages. Reads nothing from the page.
const api = globalThis.browser ?? globalThis.chrome;
const manifest = api.runtime.getManifest();
document.documentElement.dataset.eedeCors = JSON.stringify({
  version: manifest.version,
  hosts: manifest.host_permissions.map((pattern) => new URL(pattern).hostname),
});
