// Reads podio ROOT files through podio-reader and checks that eede gets the
// same events as from the edm4hep2json conversion of the same file.
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { openRootFile, readRootEvent } from "../js/loaders/rootFile.js";
import {
  formatEventData,
  determineSchemaVersion,
} from "../js/loaders/handleSchema.js";
import { getCurrentSchemaVersion } from "../js/state/globals.js";

const dir = fileURLToPath(new URL("./root/", import.meta.url));
const read = (name) => readFileSync(`${dir}${name}`, "utf8");

// rootFile reading every EDM4hep collection, as edm4hep2json converts them
const withAllCollections = (rootFile) => ({
  ...rootFile,
  collections: rootFile.file
    .collections("events")
    .filter((c) => /^(edm4hep|podio)::/.test(c.type))
    .map((c) => c.name),
});

const cases = [
  // EDM4hep 1.3, podio 1.10: TTree and RNTuple
  { file: "podio-1.10_ttree", reference: "podio-1.10_ttree", schema: 7 },
  { file: "podio-1.10_rntuple", reference: "podio-1.10_ttree", schema: 7 },
  // EDM4hep 0.99.1, podio 1.2
  { file: "podio-1.2_ttree", reference: "podio-1.2_ttree", schema: 2 },
  // EDM4hep 0.10, podio 0.17: eede's loader for these reads the JSON layout
  // of podio <= 1.0 (bare ObjectIDs, subsets as objects)
  {
    file: "podio-0.17_ttree",
    reference: "podio-0.17_ttree",
    schema: 1,
    legacy: true,
  },
];

describe.each(cases)("$file", ({ file, reference, schema, legacy }) => {
  const json = JSON.parse(read(`${reference}.edm4hep2json.json`));
  let rootFile;
  beforeAll(async () => {
    rootFile = await openRootFile(`${dir}${file}.edm4hep.root`);
  });

  test("has the events of the edm4hep2json conversion", () => {
    expect(rootFile.entries).toBe(Object.keys(json).length);
    expect(rootFile.layout).toBe(legacy ? "legacy" : "current");
  });

  test.each([0, 1, 2])(
    "event %i equals its edm4hep2json conversion",
    async (entry) => {
      const event = await readRootEvent(withAllCollections(rootFile), entry);
      const theirs = json[`Event ${entry}`];
      // Older edm4hep2json writes only collID, collType and collection per
      // collection; podio-reader adds collSchemaVersion and isSubsetColl. Below
      // podio 1.0 the file records no EDM4hep version, and edm4hep2json writes
      // its own build's.
      for (const [name, collection] of Object.entries(theirs)) {
        if (typeof collection !== "object") continue;
        for (const [key, value] of Object.entries(collection)) {
          expect(event[name][key]).toEqual(value);
        }
      }
      const versionless = legacy ? ["edm4hepVersion"] : [];
      expect(Object.keys(event).sort()).toEqual(
        Object.keys(theirs)
          .filter((k) => !versionless.includes(k))
          .sort(),
      );
      if (!legacy) expect(event.edm4hepVersion).toBe(theirs.edm4hepVersion);
    },
  );

  test.each([0, 1, 2])(
    "event %i: only the collections eede shows are read, with the same result",
    async (entry) => {
      const all = withAllCollections(rootFile);
      expect(rootFile.collections.length).toBeLessThan(all.collections.length);
      const full = await readRootEvent(all, entry);
      const shown = await readRootEvent(rootFile, entry);
      const key = `Event ${entry}`;
      expect(formatEventData({ [key]: shown }, entry)).toEqual(
        formatEventData({ [key]: full }, entry),
      );
    },
  );

  // e.g. a modern file of which only an old (schema 1) collection is read
  test("the file's schema version is kept when the collections read carry a lower one", async () => {
    expect(rootFile.schema).toBe(schema);
    const one = { ...rootFile, collections: ["EmptyClusters"] };
    const event = await readRootEvent(one, 0);
    event.EmptyClusters.collSchemaVersion = 1;
    delete event.edm4hepVersion;
    expect(determineSchemaVersion(event)).toBe(1);
    formatEventData({ "Event 0": event }, 0, rootFile.schema);
    expect(getCurrentSchemaVersion()).toBe(schema);
  });

  // e.g. a link with collections=RecoMCLinks,MCParticles
  test("a link collection without one of its ends loaded", async () => {
    const event = await readRootEvent(withAllCollections(rootFile), 0);
    const partial = Object.fromEntries(
      Object.entries(event).filter(
        ([name, value]) =>
          !value?.collType ||
          name === "MCParticles" ||
          /Association|Link/.test(value.collType),
      ),
    );
    const objects = formatEventData({ "Event 0": partial }, 0, schema);
    expect(objects.datatypes["edm4hep::MCParticle"].collection.length).toBe(
      event.MCParticles.collection.length,
    );
  });

  test.each([0, 1, 2])("eede reads event %i as from JSON", async (entry) => {
    const event = await readRootEvent(rootFile, entry);
    const fromRoot = formatEventData({ [`Event ${entry}`]: event }, entry);
    expect(getCurrentSchemaVersion()).toBe(schema);
    const fromJson = formatEventData(json, entry);
    expect(Object.keys(fromRoot.datatypes).length).toBeGreaterThan(0);
    expect(fromRoot).toEqual(fromJson);
  });
});
