// Reads podio ROOT files through podio-reader and checks that eede gets the
// same events as from the edm4hep2json conversion of the same file.
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { openRootFile, readRootEvent } from "../js/loaders/rootFile.js";
import { formatEventData } from "../js/loaders/handleSchema.js";

const dir = fileURLToPath(new URL("./root/", import.meta.url));
const reference = JSON.parse(
  readFileSync(`${dir}podio-1.10_ttree.edm4hep2json.json`, "utf8"),
);

describe.each(["ttree", "rntuple"])("podio 1.10 %s file", (layout) => {
  let rootFile;
  beforeAll(async () => {
    rootFile = await openRootFile(`${dir}podio-1.10_${layout}.edm4hep.root`);
  });

  test("has the events of the edm4hep2json conversion", () => {
    expect(rootFile.entries).toBe(Object.keys(reference).length);
  });

  test.each([0, 1, 2])(
    "event %i equals its edm4hep2json conversion",
    async (entry) => {
      const event = await readRootEvent(rootFile, entry);
      expect(event).toEqual(reference[`Event ${entry}`]);
    },
  );

  test.each([0, 1, 2])("eede reads event %i as from JSON", async (entry) => {
    const event = await readRootEvent(rootFile, entry);
    const fromRoot = formatEventData({ [`Event ${entry}`]: event }, entry);
    const fromJson = formatEventData(reference, entry);
    expect(Object.keys(fromRoot.datatypes).length).toBeGreaterThan(0);
    expect(fromRoot).toEqual(fromJson);
  });
});
