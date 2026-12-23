// The vertex relation of a reconstructed particle: startVertex in EDM4hep
// < 0.99 and in EDM4eic, decayVertex in EDM4hep >= 0.99. A particle has
// one of them.
export function vertexOf(particle) {
  return (
    particle.oneToOneRelations.decayVertex ??
    particle.oneToOneRelations.startVertex
  );
}
