import {
  deepLinkQuery,
  readDeepLink,
  viewNamed,
  viewSlug,
} from "../js/ui/deep-link.js";
import { noResponseReason } from "../js/lib/utils/cors-extension.js";
import { possibleViews } from "../js/viz/views/viewsDictionary.js";

const file =
  "https://dtn2304.jlab.org:8443//jlab-osdf-ro/eic/EPIC/a b.edm4eic.root";

describe("deep link parameters", () => {
  test("every view has its own short name", () => {
    const names = Object.keys(possibleViews);
    const slugs = names.map(viewSlug);
    expect(new Set(slugs).size).toBe(names.length);
    for (const [i, slug] of slugs.entries()) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(viewNamed(slug)).toBe(names[i]);
      expect(viewNamed(names[i])).toBe(names[i]);
    }
    expect(viewSlug("Track - MC Particle")).toBe("track-mc-particle");
    expect(viewNamed("no-such-view")).toBeUndefined();
  });

  test("a link reads back as written", () => {
    const link = {
      file,
      event: 12,
      view: "Reconstructed Particle Tree",
      collections: ["ReconstructedParticles", "MCParticles"],
    };
    const query = deepLinkQuery(link);
    expect(query).toBe(
      "file=https://dtn2304.jlab.org:8443//jlab-osdf-ro/eic/EPIC/a+b.edm4eic.root" +
        "&event=12&view=reconstructed-particle-tree" +
        "&collections=ReconstructedParticles%2CMCParticles",
    );
    expect(readDeepLink(`?${query}`)).toEqual({
      ...link,
      event: "12",
      view: "reconstructed-particle-tree",
    });
  });

  test("a fully encoded file URL, and absent parameters", () => {
    expect(
      readDeepLink(`?file=${encodeURIComponent(file)}&collections=A,%20B,`),
    ).toEqual({
      file,
      event: undefined,
      view: undefined,
      collections: ["A", "B"],
    });
    expect(readDeepLink("")).toEqual({
      file: undefined,
      event: undefined,
      view: undefined,
      collections: undefined,
    });
  });
});

describe("CORS extension hint", () => {
  afterEach(() => delete document.documentElement.dataset.eedeCors);
  const install = (hosts) =>
    (document.documentElement.dataset.eedeCors = JSON.stringify({
      version: "0.2.0",
      hosts,
    }));

  test("not installed: how to install it", () => {
    const { reason, link } = noResponseReason(file);
    expect(reason).toMatch(/install the eede CORS browser extension/);
    expect(link.href).toMatch(/extension#install$/);
  });

  test("installed, server not covered", () => {
    install(["key4hep.web.cern.ch"]);
    const { reason, link } = noResponseReason(file);
    expect(reason).toMatch(/does not cover dtn2304\.jlab\.org/);
    expect(link).toBeDefined();
  });

  test("installed and covering the server", () => {
    install(["dtn2304.jlab.org"]);
    const { reason, link } = noResponseReason(file);
    expect(reason).toMatch(/covers it: the server is down/);
    expect(link).toBeUndefined();
  });
});
