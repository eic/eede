# eede CORS extension

A browser extension that lets eede read EDM4hep ROOT files from HTTPS servers
that send no CORS headers, such as the ePIC XRootD servers' HTTPS endpoints.
eede itself does not change: it fetches the same URLs.

## How it works

One [`declarativeNetRequest`](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest)
rule ([rules.json](rules.json)) adds these headers to the responses:

| header                          | value                                          |
| ------------------------------- | ---------------------------------------------- |
| `Access-Control-Allow-Origin`   | `*`                                            |
| `Access-Control-Allow-Methods`  | `GET, HEAD, OPTIONS`                           |
| `Access-Control-Allow-Headers`  | `Range`                                        |
| `Access-Control-Expose-Headers` | `Content-Range, Content-Length, Accept-Ranges` |

The rule only applies when **all** of these hold:

- **file server** is one of:
  - `key4hep.web.cern.ch` (Key4hep test files)
  - `dtn-eic.jlab.org`, `dtn2302.jlab.org`, `dtn2304.jlab.org`
  - `epicxrd1.sdcc.bnl.gov`
- **page** is on `eic.github.io` or `key4hep.github.io`, or on `localhost` or `127.0.0.1` for development;
- **method** is `GET`, `HEAD` or `OPTIONS`.

The extension reads no pages and sends nothing anywhere. Its one script,
[detect.js](detect.js), runs on eede's pages (the page origins above) and
sets `<html data-eede-cors='{"version":"…","hosts":[…]}'>`, so that eede can
tell whether the extension is installed and covers a file's server, and
otherwise say how to install it.

- **Cookies:** with `Access-Control-Allow-Origin: *`, browsers don't let pages read responses to requests sent with cookies or HTTP authentication, so files protected by a login session stay unreadable.
- **TLS client certificates are not covered:** Chromium can send a client certificate even with requests made without credentials ([Chromium issue 409343000](https://issues.chromium.org/issues/409343000)). A file that a server protects only by client certificate can then become readable to the page origins above. Install the extension only if you trust those origins with such files, or don't keep a client certificate for these servers in the browser.
- **Adding a server:** add it to `requestDomains` in `rules.json` and to `host_permissions` in `manifest.json`.

## Install

Download `eede-cors-extension` from the
[Browser extension workflow](../../../actions/workflows/extension.yml)'s
latest run and unzip it once: the folder holds `manifest.json`, `rules.json`,
`detect.js` and this README. Or use this folder.

- **Chrome, Edge, other Chromium browsers:**
  1. Open `chrome://extensions` and turn on Developer mode.
  2. Choose **Load unpacked** and select the folder.
- **Firefox (128 or later):**
  1. Open `about:debugging#/runtime/this-firefox`.
  2. Choose **Load Temporary Add-on…** and select `manifest.json`.

  A temporary add-on stays loaded until Firefox restarts. For a permanent install it has to be signed by addons.mozilla.org.
  If the files still don't load, allow the extension's site access in `about:addons`.

## What it can't do

- **`root://` URLs:** extensions cannot open the TCP connections the XRootD protocol needs.
- **CERN EOS (`eospublic.cern.ch`):** browsers don't trust its CERN Grid CA certificate, and it redirects to plain `http://` disk servers. Extensions can change neither.
- **Servers that answer `OPTIONS` with an error:** multi-range reads need a CORS preflight, and the extension can add headers but cannot change a response's status.

## Test

```bash
node extension/test/cors-check.cjs
```

It needs Playwright with Chromium, and network access to `key4hep.web.cern.ch`. It reads that server's file from an empty local page:

- without the extension, the read is blocked;
- with it, single- and multi-range reads work, and `POST` stays blocked;
- from a page origin the rule doesn't list (`127.0.0.2`), the read is still blocked;
- the `data-eede-cors` attribute is set on a listed page origin only.
