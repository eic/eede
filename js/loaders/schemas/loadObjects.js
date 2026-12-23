import { objectTypes } from "../../lib/constants/objectTypes.js";
import { getSupportedEDM4hepTypes } from "../../state/globals.js";

function loadMembers(object, data, membersToLoad) {
  for (const member of membersToLoad) {
    const name = member.name;
    if (data[name] === undefined) continue; // load up to date data
    object[name] = data[name];
  }
}

function loadEmptyRelations(object, relations) {
  const oneToOneRelations = relations.oneToOneRelations ?? [];
  if (oneToOneRelations) object.oneToOneRelations = {};

  const oneToManyRelations = relations.oneToManyRelations ?? [];
  if (oneToManyRelations) object.oneToManyRelations = {};
  for (const { name } of oneToManyRelations) {
    object.oneToManyRelations[name] = [];
  }
}

// members: names of the members to read, when the collection's datamodel
// is not EDM4hep (see edm4eic.js); otherwise those of the EDM4hep type
export function loadPlainObject(
  collection,
  dataTypeName,
  collectionId,
  collectionName,
  schemaVersion,
  members,
) {
  const objects = [];
  const supportedEDM4hepTypes = getSupportedEDM4hepTypes(schemaVersion);

  for (const [index, collElem] of collection.entries()) {
    const newObject = new objectTypes[dataTypeName]();
    newObject.index = index;
    newObject.collectionId = collectionId;
    newObject.collectionName = collectionName;

    loadMembers(
      newObject,
      collElem,
      members?.map((name) => ({ name })) ??
        supportedEDM4hepTypes[dataTypeName].members,
    );
    loadEmptyRelations(newObject, supportedEDM4hepTypes[dataTypeName]);

    objects.push(newObject);
  }

  return objects;
}
