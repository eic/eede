// EDM4eic (ePIC reconstruction output) in eede's views.
//
// eede's views are written for EDM4hep types. These EDM4eic types have the
// same role, and the members and relations the views use (energy, momentum,
// charge, position, type, chi2, ndf; clusters, tracks, particles), so their
// collections are shown as the EDM4hep type. Their members are those of the
// EDM4eic definition stored in the file (podio's EDMDefinitions).
export const edm4eicRoles = {
  "edm4eic::ReconstructedParticle": "edm4hep::ReconstructedParticle",
  "edm4eic::Track": "edm4hep::Track",
  "edm4eic::Cluster": "edm4hep::Cluster",
  "edm4eic::Vertex": "edm4hep::Vertex",
};

// Relations that EDM4eic names differently from EDM4hep
const renamedRelations = {
  "edm4eic::Vertex": { associatedParticles: "particles" },
};

// The final particles of EICrecon: collections are chosen by following
// their relations.
const seedName = "ReconstructedParticles";

// edm4eic::TrackCollection -> edm4eic::Track; a link collection's type is
// its own (podio::LinkCollection<From,To>)
function valueType(collType) {
  return collType.startsWith("podio::LinkCollection")
    ? collType
    : collType.replace(/Collection$/, "");
}

// podio::LinkCollection<edm4eic::Track,edm4hep::MCParticle>
//   -> podio::LinkCollection<edm4hep::Track,edm4hep::MCParticle>
function linkAsEdm4hep(collType) {
  const match = /^podio::LinkCollection<(.+),(.+)>$/.exec(collType);
  if (match === null) return undefined;
  const [from, to] = [match[1], match[2]].map((t) => edm4eicRoles[t] ?? t);
  // eede shows links to MC particles only
  if (!from.startsWith("edm4hep::") || to !== "edm4hep::MCParticle") {
    return undefined;
  }
  const result = `podio::LinkCollection<${from},${to}>`;
  return result === collType ? undefined : result;
}

/** The EDM4hep type eede shows an EDM4eic type as, or undefined. */
export function edm4hepRole(type) {
  return edm4eicRoles[type] ?? linkAsEdm4hep(type);
}

export function hasEdm4eic(file) {
  return file.metadata.datamodels.has("edm4eic");
}

// ObjectIDs an object points to: OneToOne relations are [ObjectID] (podio
// >= 1.1) or ObjectID, OneToMany relations [ObjectID, ...]
function pointsTo(value) {
  return [value]
    .flat()
    .filter(
      (id) => id !== null && typeof id === "object" && "collectionID" in id,
    )
    .filter((id) => id.index >= 0);
}

/**
 * The collections eede reads from a file with EDM4eic: ReconstructedParticles,
 * the collections its objects point to (tracks, clusters, particle IDs),
 * the links and vertices that point into these, and the MC particles the
 * links point to. Other collections of these types (truth-seeded or
 * unfiltered variants, boosted copies of the MC particles) would show the
 * same particles twice. Found from the first 10 events: what their
 * particles point to; links and vertices from the first of them with
 * particles, and links also by EICrecon's names. [] if none has particles.
 * readEdm4eicEvent adds what a later event points to besides.
 */
export async function edm4eicCollections(file) {
  const infos = file.collections("events").filter((c) => !c.isSubset);
  const seed = infos.find(
    (c) =>
      c.name === seedName &&
      valueType(c.type) === "edm4eic::ReconstructedParticle",
  );
  if (seed === undefined) return [];
  const nameOf = new Map(infos.map((c) => [c.id, c.name]));
  const known = new Set(nameOf.keys());

  // What the particles of the first 10 events point to
  const entries = Math.min(await file.entries("events"), 10);
  const selected = new Set([seed.id]);
  let entry; // the first of these events with particles
  for (let e = 0; e < entries; e++) {
    const event = await file.readEventJson(e, { collections: [seedName] });
    const particles = event[seedName].collection;
    if (particles.length > 0) entry ??= e;
    for (const particle of particles) {
      for (const value of Object.values(particle)) {
        for (const id of pointsTo(value)) {
          if (known.has(id.collectionID)) selected.add(id.collectionID);
        }
      }
    }
  }
  if (entry === undefined) return [];

  // Links whose "from" and vertices whose particles are in the collections
  // selected so far; then the MC particles these links point to
  const core = new Set(selected);
  const inCore = (value) =>
    pointsTo(value).some((id) => core.has(id.collectionID));
  const pointing = infos.filter(
    (c) =>
      valueType(c.type) === "edm4eic::Vertex" ||
      linkAsEdm4hep(valueType(c.type)) !== undefined,
  );
  const event = await file.readEventJson(entry, {
    collections: pointing.map((c) => c.name),
  });
  for (const c of pointing) {
    const objects = event[c.name].collection;
    if (valueType(c.type) === "edm4eic::Vertex") {
      if (objects.some((v) => inCore(v.associatedParticles))) {
        selected.add(c.id);
      }
      continue;
    }
    // EICrecon names the links of EcalBarrelClusters EcalBarrelClusterLinks:
    // this finds links that are empty in the probed event
    const byName = [...core].some(
      (id) => `${nameOf.get(id).replace(/s$/, "")}Links` === c.name,
    );
    if (!byName && !objects.some((link) => inCore(link.from))) continue;
    selected.add(c.id);
    for (const link of objects) {
      for (const id of pointsTo(link.to)) {
        if (known.has(id.collectionID)) selected.add(id.collectionID);
      }
    }
  }

  return infos.filter((c) => selected.has(c.id)).map((c) => c.name);
}

// EICrecon names the links of EcalBarrelClusters EcalBarrelClusterLinks
function linksNamedFor(infos, name) {
  return infos.find(
    (c) =>
      c.name === `${name.replace(/s$/, "")}Links` &&
      linkAsEdm4hep(valueType(c.type)) !== undefined,
  );
}

/**
 * One event of a file with EDM4eic (edm4hep2json layout): the collections
 * edm4eicCollections found, and besides those the event's particles and
 * links point to (by the same rules: a track, cluster, particle ID or vertex
 * collection, or MC particles, first used after the events it looked at),
 * with the links EICrecon names after them. Each step is one more read.
 */
export async function readEdm4eicEvent(file, entry, collections, layout) {
  const infos = file.collections("events").filter((c) => !c.isSubset);
  const byId = new Map(infos.map((c) => [c.id, c]));
  const byName = new Map(infos.map((c) => [c.name, c]));
  const read = new Set(collections);
  const event = await file.readEventJson(entry, { collections, layout });
  let follow = collections;
  for (;;) {
    const more = new Set();
    for (const name of follow) {
      const type = valueType(byName.get(name)?.type ?? "");
      const isParticle = type === "edm4eic::ReconstructedParticle";
      if (!isParticle && linkAsEdm4hep(type) === undefined) continue;
      for (const object of event[name]?.collection ?? []) {
        const values = isParticle ? Object.values(object) : [object.to];
        for (const id of values.flatMap(pointsTo)) {
          const target = byId.get(id.collectionID);
          if (target !== undefined && !read.has(target.name)) {
            more.add(target.name);
          }
        }
      }
    }
    for (const name of [...more]) {
      const links = linksNamedFor(infos, name);
      if (links !== undefined && !read.has(links.name)) more.add(links.name);
    }
    if (more.size === 0) return event;
    follow = [...more];
    for (const name of follow) read.add(name);
    Object.assign(
      event,
      await file.readEventJson(entry, { collections: follow, layout }),
    );
  }
}

/**
 * Shows the EDM4eic collections of one event (edm4hep2json layout) as their
 * EDM4hep roles, in place:
 * - collType edm4eic::XCollection -> edm4hep::XCollection, and link types
 *   likewise; datamodelType keeps the original;
 * - members and relations: those of the EDM4eic definition, which the
 *   loader reads instead of the EDM4hep ones (e.g. a particle's
 *   startVertex, where EDM4hep >= 0.99 has decayVertex);
 * - relations EDM4eic names differently from EDM4hep are renamed;
 * - collSchemaVersion (EDM4eic's) is moved to datamodelSchemaVersion, so
 *   that eede picks its schema from the EDM4hep collections;
 * - ParticleID.particle, which EICrecon leaves unset, is set from
 *   ReconstructedParticle.particleIDs.
 */
export function showEdm4eicAsEdm4hep(event, file) {
  const byId = new Map();
  for (const coll of Object.values(event)) {
    if (coll === null || typeof coll !== "object" || !coll.collType) continue;
    byId.set(coll.collID, coll);
    const type = valueType(coll.collType);
    const role = edm4hepRole(type);
    if (role === undefined) continue;

    coll.datamodelType = coll.collType;
    coll.datamodelSchemaVersion = coll.collSchemaVersion;
    delete coll.collSchemaVersion;
    if (edm4eicRoles[type] === undefined) {
      coll.collType = role; // a link collection
      continue;
    }
    coll.collType = `${role}Collection`;
    const definition = file.datatype(type);
    const renamed = renamedRelations[type] ?? {};
    if (definition !== undefined) {
      coll.members = [...definition.members, ...definition.vectorMembers].map(
        (m) => m.name,
      );
      const asEdm4hep = (relation) => ({
        name: renamed[relation.name] ?? relation.name,
        type: edm4eicRoles[relation.type] ?? relation.type,
      });
      coll.oneToOneRelations = definition.oneToOneRelations?.map(asEdm4hep);
      coll.oneToManyRelations = definition.oneToManyRelations?.map(asEdm4hep);
    }
    for (const [from, to] of Object.entries(renamed)) {
      for (const object of coll.collection) {
        if (from in object) {
          object[to] = object[from];
          delete object[from];
        }
      }
    }
  }

  for (const coll of byId.values()) {
    if (coll.datamodelType !== "edm4eic::ReconstructedParticleCollection") {
      continue;
    }
    for (const [index, particle] of coll.collection.entries()) {
      for (const id of pointsTo(particle.particleIDs ?? [])) {
        const pid = byId.get(id.collectionID)?.collection[id.index];
        if (pid === undefined || pointsTo(pid.particle).length > 0) continue;
        pid.particle = [{ collectionID: coll.collID, index }];
      }
    }
  }
  return event;
}
