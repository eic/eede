// Files listed under "or an example" in the input dialog. Relative URLs are
// files of this repository (deployed with eede); the ePIC files are copied
// from eic/epic's CI by .github/workflows/examples.yml.
const epic = "https://eic.github.io/eede/examples/epic/";

export const examples = [
  {
    label: "EDM4hep test file, podio 1.10, TTree (3 events)",
    url: "test/root/podio-1.10_ttree.edm4hep.root",
  },
  {
    label: "EDM4hep test file, podio 1.10, RNTuple (3 events)",
    url: "test/root/podio-1.10_rntuple.edm4hep.root",
  },
  {
    label: "EDM4hep < 0.99 test file, podio 0.17, TTree (3 events)",
    url: "test/root/podio-0.17_ttree.edm4hep.root",
  },
  {
    label: "ePIC simulation: π⁻ gun, 1–20 GeV, RNTuple (100 events)",
    url: `${epic}sim_pi_1GeV_20GeV_epic_craterlake.edm4hep.root`,
  },
  {
    label: "ePIC simulation: e⁻ gun, 1–20 GeV, RNTuple (100 events)",
    url: `${epic}sim_e_1GeV_20GeV_epic_craterlake.edm4hep.root`,
  },
];
