// Reads EDM4hep events directly from podio ROOT files (TTree or RNTuple),
// through podio-reader and JSROOT. Each event is converted on demand into
// the same JSON that edm4hep2json writes, so the rest of eede is unchanged.
import { PodioFile } from "podio-reader";

// What edm4hep2json converts: EDM4hep datatypes and links between them.
// A subset collection's type is unknown before it is read when the file
// has no podio_metadata (its type then comes from what it points to).
function isEDM4hepType(collType) {
  return (
    collType.startsWith("edm4hep::") ||
    collType.startsWith("podio::LinkCollection")
  );
}

// 64-bit integers above 2^53 come back as BigInt; edm4hep2json JSON read
// with JSON.parse gives (rounded) numbers there, which is what eede handles.
function bigIntsToNumbers(value) {
  if (typeof value === "bigint") return Number(value);
  if (Array.isArray(value)) return value.map(bigIntsToNumbers);
  if (value !== null && typeof value === "object") {
    const out = {};
    for (const [key, item] of Object.entries(value)) {
      out[key] = bigIntsToNumbers(item);
    }
    return out;
  }
  return value;
}

/**
 * Opens a podio ROOT file: a File picked by the user, an http(s) URL, or a
 * path (node). Only the file's metadata is read here.
 */
export async function openRootFile(source) {
  const file = await PodioFile.open(source, {
    onWarning: (message) => console.warn(`podio-reader: ${message}`),
  });
  if (!file.categories.includes("events")) {
    throw new Error("The ROOT file has no podio 'events' frames");
  }
  const collections = file
    .collections("events")
    .filter((c) => isEDM4hepType(c.type) || (c.isSubset && c.type === ""))
    .map((c) => c.name);
  const entries = await file.entries("events");
  return { file, collections, entries };
}

/** One event, as edm4hep2json writes it under "Event <entry>". */
export async function readRootEvent(rootFile, entry) {
  const event = await rootFile.file.readEventJson(entry, {
    collections: rootFile.collections,
  });
  const out = {};
  for (const [name, value] of Object.entries(event)) {
    if (typeof value === "object" && !isEDM4hepType(value.collType)) continue;
    out[name] = bigIntsToNumbers(value);
  }
  return out;
}
