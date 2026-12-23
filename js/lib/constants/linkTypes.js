import {
  ParentLink,
  DaughterLink,
  MCRecoParticleAssociation,
  MCRecoClusterParticleAssociation,
  MCRecoTrackParticleAssociation,
  Clusters,
  Tracks,
  Particles,
  Vertex,
  ParticleIDLink,
} from "../../viz/items/itemLink.js";

export const linkTypes = {
  parents: ParentLink,
  daughters: DaughterLink,
  "edm4hep::MCRecoParticleAssociation": MCRecoParticleAssociation,
  "podio::LinkCollection<edm4hep::ReconstructedParticle,edm4hep::MCParticle>":
    MCRecoParticleAssociation,
  "edm4hep::MCRecoClusterParticleAssociation": MCRecoClusterParticleAssociation,
  "podio::LinkCollection<edm4hep::Cluster,edm4hep::MCParticle>":
    MCRecoClusterParticleAssociation,
  "edm4hep::MCRecoTrackParticleAssociation": MCRecoTrackParticleAssociation,
  "podio::LinkCollection<edm4hep::Track,edm4hep::MCParticle>":
    MCRecoTrackParticleAssociation,
  clusters: Clusters,
  tracks: Tracks,
  particles: Particles,
  particle: Particles,
  startVertex: Vertex,
  decayVertex: Vertex,
  associatedParticle: Vertex,
  particleIDs: ParticleIDLink,
};
