// The eede CORS browser extension (extension/ in this repository) adds CORS
// headers to the responses of listed file servers, such as the ePIC XRootD
// servers' HTTPS endpoints. On eede's pages it sets
// <html data-eede-cors='{"version":..,"hosts":[..]}'>.

export const extensionInstructions = {
  text: "How to install the eede CORS extension",
  href: "https://github.com/eic/eede/tree/main/extension#install",
};

/** { version, hosts } of the installed extension, or null. */
export function corsExtension() {
  const data = document.documentElement.dataset.eedeCors;
  if (data === undefined) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

/**
 * Why a request to url got no readable response, and the link to show
 * with it: { reason, link }.
 */
export function noResponseReason(url) {
  const host = new URL(url).hostname;
  const extension = corsExtension();
  if (extension === null) {
    return {
      reason:
        `${host} did not answer, or sends no CORS headers, which browsers need to let a page read a file from another site. ` +
        "For servers without them, such as the ePIC XRootD servers' HTTPS endpoints, install the eede CORS browser extension.",
      link: extensionInstructions,
    };
  }
  if (!extension.hosts.includes(host)) {
    return {
      reason:
        `${host} did not answer, or sends no CORS headers. The eede CORS extension (${extension.version}) is installed, but does not cover ${host}; ` +
        `it covers ${extension.hosts.join(", ")}. A server can be added to its rules.`,
      link: extensionInstructions,
    };
  }
  return {
    reason:
      `${host} did not answer. The eede CORS extension (${extension.version}) covers it: ` +
      "the server is down, unreachable from this network, or does not serve HTTPS on that port.",
  };
}
