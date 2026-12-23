// Tells eede that this extension is installed, and which file servers it
// covers: sets <html data-eede-cors='{"version":..,"hosts":[..]}'> on eede's
// pages. Reads nothing from the page.
const api = globalThis.browser ?? globalThis.chrome;
const manifest = api.runtime.getManifest();
const hostname = (pattern) => new URL(pattern).hostname;
// host_permissions: the file servers, and eede's pages (where this runs)
const pages = new Set(
  manifest.content_scripts.flatMap((script) => script.matches).map(hostname),
);
document.documentElement.dataset.eedeCors = JSON.stringify({
  version: manifest.version,
  hosts: manifest.host_permissions
    .map(hostname)
    .filter((host) => !pages.has(host)),
});
