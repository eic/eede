export function positionOneWay(viewObjects, fromCollectionName, relationName) {
  const relations =
    viewObjects.datatypes[fromCollectionName].oneToOne[relationName];

  const fromCollection = relations.map((relation) => relation.from);
  const toCollection = relations.map((relation) => relation.to);

  if (fromCollection.length === 0 || toCollection.length === 0) {
    return [0, 0];
  }

  const topMargin = 50;
  const horizontalGapPercentage = 0.5;

  const fromWidth = fromCollection[0].width;
  const toWidth = toCollection[0].width;
  const fromHorizontalGap = horizontalGapPercentage * fromWidth;
  const toHorizontalGap = horizontalGapPercentage * toWidth;
  const gap = 2 * (fromWidth + toWidth);
  const totalWidth = gap + fromWidth + toWidth;

  const width = totalWidth > window.innerWidth ? totalWidth : window.innerWidth;

  const fromHeight = fromCollection[0].height;
  const toHeight = toCollection[0].height;

  const height = Math.max(fromHeight, toHeight);
  const verticalGap = 0.3 * height;

  const totalHeight =
    fromCollection.length * (height + verticalGap) + verticalGap;

  const fromX = width / 2 - fromWidth - fromHorizontalGap;
  const toX = width / 2 + toHorizontalGap;
  const space = height + verticalGap;

  // One row per "from" object, grouped by the object they point to, which
  // is placed once, beside the middle of its group (e.g. the particle IDs
  // of several detectors for one reconstructed particle)
  const groups = new Map();
  relations.forEach(({ from, to }) => {
    if (!groups.has(to)) groups.set(to, []);
    groups.get(to).push(from);
  });
  let row = 0;
  for (const [to, froms] of groups) {
    to.x = toX;
    to.y = topMargin + (row + froms.length / 2) * space - toHeight / 2;
    for (const from of froms) {
      from.x = fromX;
      from.y = topMargin + row * space + space / 2 - fromHeight / 2;
      row += 1;
    }
  }

  return [width, totalHeight + topMargin];
}
