// EDM4eic collections (ePIC reconstruction output) shown as EDM4hep, on a
// small synthetic event. EDM4EIC_FILE=<path> also checks a real
// EICrecon output file (e.g. one of eic/epic's CI artifacts).
import {
  edm4eicCollections,
  showEdm4eicAsEdm4hep,
} from "../js/loaders/edm4eic.js";
import { openRootFile, readRootEvent } from "../js/loaders/rootFile.js";
import { formatEventData } from "../js/loaders/handleSchema.js";

const unset = { index: -1, collectionID: 4294967295 };
const id = (collectionID, index) => ({ collectionID, index });
const coll = (collID, collType, collection, collSchemaVersion = 90000) => ({
  collID,
  collType,
  collSchemaVersion,
  isSubsetColl: false,
  collection,
});
const mcParticle = (PDG) => ({
  PDG,
  generatorStatus: 1,
  simulatorStatus: 0,
  charge: 0,
  time: 0,
  mass: 0,
  vertex: { x: 0, y: 0, z: 0 },
  endpoint: { x: 0, y: 0, z: 0 },
  momentum: { x: 0, y: 0, z: 1 },
  momentumAtEndpoint: { x: 0, y: 0, z: 1 },
  parents: [],
  daughters: [],
});
const particle = (clusters, tracks, particleIDs) => ({
  type: 0,
  energy: 1,
  momentum: { x: 0, y: 0, z: 1 },
  referencePoint: { x: 0, y: 0, z: 0 },
  charge: -1,
  mass: 0.14,
  goodnessOfPID: 0,
  PDG: -211,
  clusters,
  tracks,
  particles: [],
  particleIDs,
  startVertex: [unset],
});
const cluster = (energy) => ({
  type: 0,
  energy,
  position: { x: 0, y: 0, z: 0 },
  intrinsicTheta: 0.1,
  clusters: [],
  hits: [],
});
const link = (from, to) => ({ weight: 1, from, to });

function makeEvent() {
  return {
    ReconstructedParticles: coll(
      1,
      "edm4eic::ReconstructedParticleCollection",
      [
        particle([id(11, 0)], [id(20, 0)], [id(30, 0)]),
        // a cluster in a second collection, at index 1
        particle([id(12, 1)], [], []),
      ],
    ),
    EcalBarrelClusters: coll(11, "edm4eic::ClusterCollection", [cluster(1)]),
    EcalEndcapNClusters: coll(12, "edm4eic::ClusterCollection", [
      cluster(2),
      cluster(3),
    ]),
    CentralCKFTracks: coll(20, "edm4eic::TrackCollection", [
      {
        type: 0,
        position: { x: 0, y: 0, z: 0 },
        momentum: { x: 0, y: 3, z: 4 },
        charge: -1,
        chi2: 1,
        ndf: 2,
        pdg: -211,
        measurements: [],
        tracks: [],
        trajectory: [unset],
      },
    ]),
    DRICHParticleIDs: coll(
      30,
      "edm4hep::ParticleIDCollection",
      [
        {
          type: 0,
          PDG: -211,
          algorithmType: 0,
          likelihood: 0,
          parameters: [],
          particle: [unset],
        },
      ],
      6,
    ),
    CentralTrackVertices: coll(40, "edm4eic::VertexCollection", [
      {
        type: 0,
        chi2: 1,
        ndf: 1,
        position: { x: 0, y: 0, z: 0, t: 0 },
        associatedParticles: [id(1, 1)],
      },
    ]),
    MCParticles: coll(
      50,
      "edm4hep::MCParticleCollection",
      [mcParticle(-211), mcParticle(22)],
      6,
    ),
    ReconstructedParticleLinks: coll(
      60,
      "podio::LinkCollection<edm4eic::ReconstructedParticle,edm4hep::MCParticle>",
      [link(id(1, 1), id(50, 0))],
      1,
    ),
    EcalEndcapNClusterLinks: coll(
      61,
      "podio::LinkCollection<edm4eic::Cluster,edm4hep::MCParticle>",
      [link(id(12, 1), id(50, 1))],
      1,
    ),
    CentralCKFTrackLinks: coll(
      62,
      "podio::LinkCollection<edm4eic::Track,edm4hep::MCParticle>",
      [link(id(20, 0), id(50, 0))],
      1,
    ),
    // no eede view: cluster-track links
    EcalEndcapNTrackClusterLinks: coll(
      63,
      "podio::LinkCollection<edm4eic::Cluster,edm4eic::Track>",
      [link(id(12, 0), id(20, 0))],
      1,
    ),
    // not related to the final particles
    CentralCKFTruthSeededTracks: coll(21, "edm4eic::TrackCollection", []),
    MCParticlesHeadOnFrameNoBeamFX: coll(
      51,
      "edm4hep::MCParticleCollection",
      [mcParticle(-211)],
      6,
    ),
    CentralCKFTruthSeededTrackLinks: coll(
      64,
      "podio::LinkCollection<edm4eic::Track,edm4hep::MCParticle>",
      [link(id(21, 0), id(51, 0))],
      1,
    ),
  };
}

const definitions = {
  "edm4eic::Track": {
    members: [
      "type",
      "position",
      "momentum",
      "charge",
      "chi2",
      "ndf",
      "pdg",
    ].map((name) => ({ name })),
    vectorMembers: [],
  },
  "edm4eic::Cluster": {
    members: ["type", "energy", "position", "intrinsicTheta"].map((name) => ({
      name,
    })),
    vectorMembers: [],
  },
};

// The part of a PodioFile that edm4eic.js uses
function fakeFile(event) {
  return {
    datatype: (type) => definitions[type],
    collections: () =>
      Object.entries(event).map(([name, c]) => ({
        name,
        id: c.collID,
        type: c.collType,
        isSubset: false,
      })),
    entries: async () => 1,
    readEventJson: async (_, { collections }) =>
      Object.fromEntries(
        collections.map((name) => [
          name,
          JSON.parse(JSON.stringify(event[name])),
        ]),
      ),
  };
}

describe("synthetic EDM4eic event", () => {
  test("collections: the final particles and what relates to them", async () => {
    const names = await edm4eicCollections(fakeFile(makeEvent()));
    expect(names.sort()).toEqual(
      [
        "ReconstructedParticles",
        "EcalBarrelClusters",
        "EcalEndcapNClusters",
        "CentralCKFTracks",
        "DRICHParticleIDs",
        "CentralTrackVertices",
        "ReconstructedParticleLinks",
        "EcalEndcapNClusterLinks",
        "CentralCKFTrackLinks",
        "MCParticles",
      ].sort(),
    );
  });

  describe("shown as EDM4hep", () => {
    const event = makeEvent();
    showEdm4eicAsEdm4hep(event, fakeFile(event));
    const vis = formatEventData({ "Event 0": event }, 0);
    const { datatypes, associations } = vis;
    const [p0, p1] = datatypes["edm4hep::ReconstructedParticle"].collection;

    test("types and schema", () => {
      expect(event.CentralCKFTracks.collType).toBe("edm4hep::TrackCollection");
      expect(event.CentralCKFTracks.datamodelType).toBe(
        "edm4eic::TrackCollection",
      );
      expect(event.ReconstructedParticleLinks.collType).toBe(
        "podio::LinkCollection<edm4hep::ReconstructedParticle,edm4hep::MCParticle>",
      );
      // no EDM4hep link with a Track end: left as is
      expect(event.EcalEndcapNTrackClusterLinks.collType).toBe(
        "podio::LinkCollection<edm4eic::Cluster,edm4eic::Track>",
      );
      // the EDM4eic schema version (90000) does not pick eede's schema
      expect(event.CentralCKFTracks.collSchemaVersion).toBeUndefined();
    });

    test("members from the file's EDM4eic definition", () => {
      const [track] = datatypes["edm4hep::Track"].collection;
      expect(track.momentum).toEqual({ x: 0, y: 3, z: 4 });
      expect(track.pdg).toBe(-211);
      expect(datatypes["edm4hep::Cluster"].collection[0].intrinsicTheta).toBe(
        0.1,
      );
    });

    test("relations into several collections", () => {
      expect(p0.oneToManyRelations.clusters.map((l) => l.to.energy)).toEqual([
        1,
      ]);
      expect(p1.oneToManyRelations.clusters.map((l) => l.to.energy)).toEqual([
        3,
      ]);
      expect(p0.oneToManyRelations.tracks[0].to.pdg).toBe(-211);
    });

    test("vertex particles and particle ID back-references", () => {
      const [vertex] = datatypes["edm4hep::Vertex"].collection;
      expect(vertex.oneToManyRelations.particles[0].to).toBe(p1);
      const [pid] = datatypes["edm4hep::ParticleID"].collection;
      expect(pid.oneToOneRelations.particle.to).toBe(p0);
    });

    test("links to MC particles", () => {
      const mc = datatypes["edm4hep::MCParticle"].collection;
      const links = (type) =>
        associations[
          `podio::LinkCollection<edm4hep::${type},edm4hep::MCParticle>`
        ];
      expect(links("ReconstructedParticle").map((l) => [l.from, l.to])).toEqual(
        [[p1, mc[0]]],
      );
      expect(links("Cluster")[0].from.energy).toBe(3);
      expect(links("Cluster")[0].to).toBe(mc[1]);
      expect(links("Track")[0].to).toBe(mc[0]);
    });
  });
});

const realFile = process.env.EDM4EIC_FILE;
(realFile ? describe : describe.skip)("EICrecon output file", () => {
  test("particles, tracks, clusters and links of the first events", async () => {
    const rootFile = await openRootFile(realFile);
    expect(rootFile.collections).toContain("ReconstructedParticles");
    expect(rootFile.collections).toContain("MCParticles");
    expect(rootFile.collections).not.toContain(
      "MCParticlesHeadOnFrameNoBeamFX",
    );
    for (const entry of [0, 1, 2]) {
      const vis = formatEventData(
        { [`Event ${entry}`]: await readRootEvent(rootFile, entry) },
        entry,
      );
      const particles =
        vis.datatypes["edm4hep::ReconstructedParticle"].collection;
      for (const p of particles) {
        for (const l of p.oneToManyRelations.clusters)
          expect(l.to.energy).toBeGreaterThan(0);
        for (const l of p.oneToManyRelations.tracks)
          expect(l.to.momentum).toBeDefined();
      }
      const links =
        vis.associations[
          "podio::LinkCollection<edm4hep::ReconstructedParticle,edm4hep::MCParticle>"
        ];
      expect(links.length).toBeGreaterThan(0);
    }
  }, 300000);
});
