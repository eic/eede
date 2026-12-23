import { EDMObject } from "./itemEDMObject.js";
import { addLinesToBox } from "../draw/font.js";
import { objectColor } from "../../lib/constants/vizStyles.js";

class Track extends EDMObject {
  constructor() {
    super();
    this.width = 140;
    this.height = 180;
    this.titleName = "Track";
    this.color = objectColor.violet100;
    this.colorOnHover = objectColor.violet200;
    this.colorOnClick = objectColor.violet300;
    this.lineColor = objectColor.violet400;
  }

  async draw() {
    const [box, nextY] = await super.draw();

    const lines = [];
    lines.push("ID: " + this.index);
    lines.push("type: " + this.type);
    const chi2 = parseInt(this.chi2 * 100) / 100;
    const ndf = parseInt(this.ndf * 100) / 100;
    const chiNdf = `${chi2}/${ndf}`;
    this.chiNdf = chiNdf;
    lines.push("chi2/ndf = " + chiNdf);
    if (this.momentum !== undefined) {
      // EDM4eic: momentum at the vertex instead of track states
      const { x, y, z } = this.momentum;
      const p = Math.sqrt(x * x + y * y + z * z);
      lines.push("p = " + parseInt(p * 100) / 100 + " GeV");
      lines.push("charge = " + this.charge);
      lines.push("PDG = " + this.pdg); // the mass hypothesis of the fit
    } else {
      lines.push("dEdx = " + this.dEdx);
      const trackerHitsCount = this.trackerHitsCount;
      lines.push("tracker hits: " + trackerHitsCount);
    }

    addLinesToBox(lines, box, nextY);
  }

  static setup(trackCollection) {
    trackCollection.forEach((track) => {
      track.trackerHitsCount = track.oneToManyRelations["trackerHits"].length;
    });
  }
}

export { Track };
