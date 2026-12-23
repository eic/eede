// Reads EDM4hep events directly from podio ROOT files (TTree or RNTuple),
// through podio-reader and JSROOT. Each event is converted on demand into
// the same JSON that edm4hep2json writes, so the rest of eede is unchanged.
import { PodioFile } from "podio-reader";
import { determineSchemaVersion } from "./handleSchema.js";
import { supportedEDM4hepTypes } from "../../model/datatypes.js";
import {
  edm4eicCollections,
  hasEdm4eic,
  readEdm4eicEvent,
  showEdm4eicAsEdm4hep,
} from "./edm4eic.js";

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
  const infos = file
    .collections("events")
    .filter((c) => isEDM4hepType(c.type) || (c.isSubset && c.type === ""));
  const schema = eedeSchemaVersion(file, infos);
  const shown = new Set(Object.keys(shownTypes(schema)));
  // Only the collections eede's loader for this schema uses: the other
  // types are never shown, and relations into them stay valid IDs. A subset
  // of unknown type (file without metadata) is read: it holds IDs only.
  let collections = infos
    .filter((c) => shown.has(valueType(c.type)) || c.type === "")
    .map((c) => c.name);
  // EDM4eic reconstruction output (ePIC): instead, its final particles and
  // what they relate to, shown as EDM4hep (edm4eic.js)
  let edm4eic = false;
  if (hasEdm4eic(file)) {
    const found = await edm4eicCollections(file);
    edm4eic = found.length > 0;
    if (edm4eic) collections = found;
  }
  const entries = await file.entries("events");
  // eede's loaders for schema 0 and 1 (EDM4hep < 0.99) read the JSON of
  // edm4hep2json with podio <= 1.0: a OneToOne relation is a bare ObjectID,
  // where podio >= 1.1 writes an array of one.
  const layout = schema <= 1 ? "legacy" : "current";
  return { file, collections, entries, layout, schema, edm4eic };
}

// The schema version eede will pick for the file's events (see
// handleSchema.js), from what their JSON will hold.
function eedeSchemaVersion(file, infos) {
  const header = Object.fromEntries(
    infos.map((c) => [c.name, { collSchemaVersion: c.schemaVersion }]),
  );
  const edm4hep = file.metadata.datamodelVersions.get("edm4hep");
  if (edm4hep !== undefined) {
    header.edm4hepVersion = `${edm4hep.major}.${edm4hep.minor}.${edm4hep.patch}`;
  }
  return determineSchemaVersion(header);
}

// The types the loader for an eede schema version reads (handleSchema.js).
function shownTypes(schema) {
  if (schema === 0) return supportedEDM4hepTypes.old;
  return supportedEDM4hepTypes[Math.min(schema, 4)];
}

// edm4hep::MCParticleCollection -> edm4hep::MCParticle; a link collection's
// type is its own (podio::LinkCollection<From,To>)
function valueType(collType) {
  return collType.startsWith("podio::LinkCollection")
    ? collType
    : collType.replace(/Collection$/, "");
}

/** One event, as edm4hep2json writes it under "Event <entry>". */
export async function readRootEvent(rootFile, entry) {
  const event = rootFile.edm4eic
    ? await readEdm4eicEvent(
        rootFile.file,
        entry,
        rootFile.collections,
        rootFile.layout,
      )
    : await rootFile.file.readEventJson(entry, {
        collections: rootFile.collections,
        layout: rootFile.layout,
      });
  if (hasEdm4eic(rootFile.file)) showEdm4eicAsEdm4hep(event, rootFile.file);
  const out = {};
  for (const [name, value] of Object.entries(event)) {
    if (typeof value === "object" && !isEDM4hepType(value.collType)) continue;
    out[name] = bigIntsToNumbers(value);
  }
  return out;
}
