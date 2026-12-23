import { linkTypes } from "../../lib/constants/linkTypes.js";
import { getSupportedEDM4hepTypes } from "../../state/globals.js";
import { loadPlainObject } from "./loadObjects.js";

// The object an ObjectID points to, among the loaded objects of a type;
// each relation is resolved by its own collection ID, as one relation can
// point into several collections (e.g. clusters of different calorimeters)
function objectFor(visObjects, type, id) {
  if (id === undefined || id.index < 0) return undefined;
  const byCollection = (visObjects.byCollection ??= new Map());
  const key = `${type} ${id.collectionID}`;
  if (!byCollection.has(key)) {
    byCollection.set(
      key,
      visObjects.datatypes[type].collection.filter(
        (object) => object.collectionId === id.collectionID,
      ),
    );
  }
  return byCollection.get(key)[id.index];
}

export function handleSchema4Event(eventData) {
  const visObjects = {
    datatypes: {},
    associations: {},
  };

  const supportedEDM4hepTypes = getSupportedEDM4hepTypes("4");

  // Select only Datatype collections
  const supportedDataTypeNames = Object.keys(supportedEDM4hepTypes).filter(
    (type) => {
      if (type.includes("Link")) {
        return false;
      }

      return true;
    },
  );

  // Select only Link collections
  const supportedLinkNames = Object.keys(supportedEDM4hepTypes).filter(
    (object) => object.includes("Link"),
  );

  supportedDataTypeNames.forEach((dataTypeName) => {
    visObjects.datatypes[dataTypeName] = {
      collection: [],
      oneToMany: {},
      oneToOne: {},
    };
  });

  supportedLinkNames.forEach((linkName) => {
    visObjects.associations[linkName] = [];
  });

  for (const dataTypeName of supportedDataTypeNames) {
    const supportedCollName = `${dataTypeName}Collection`;
    const possibleOneToOneRelations =
      supportedEDM4hepTypes[dataTypeName].oneToOneRelations ?? [];
    const possibleOneToManyRelations =
      supportedEDM4hepTypes[dataTypeName].oneToManyRelations ?? [];

    for (const [collName, collObj] of Object.entries(eventData)) {
      if (collObj.collType !== supportedCollName) {
        continue;
      }

      const collection = collObj.collection;
      const collectionId = collObj.collID;

      if (collection.length === 0) {
        continue;
      }

      // console.log(`Loading collection: ${collObj.collType}`);
      // console.log(`  - size: ${collection.length}`);
      // console.log(collObj);

      // Check for subset collection
      // TODO: Do not ignore subset collections
      if (collObj.isSubsetColl) {
        continue;
      }

      const objectCollection = loadPlainObject(
        collection,
        dataTypeName,
        collectionId,
        collName,
        "4",
        collObj.members,
      );
      visObjects.datatypes[dataTypeName].collection.push(...objectCollection);
    }

    possibleOneToOneRelations.forEach((relation) => {
      visObjects.datatypes[dataTypeName].oneToOne[relation.name] = [];
    });

    possibleOneToManyRelations.forEach((relation) => {
      visObjects.datatypes[dataTypeName].oneToMany[relation.name] = [];
    });
  }

  for (const dataTypeName of supportedDataTypeNames) {
    const supportedCollType = `${dataTypeName}Collection`;

    for (const collObj of Object.values(eventData)) {
      if (collObj.collType !== supportedCollType) {
        continue;
      }
      // The relations of the collection's own datamodel when it is not
      // EDM4hep (see edm4eic.js): those eede has a link type for
      const ownRelations = (relations) =>
        relations?.filter((rel) => rel.name in linkTypes);
      const possibleOneToOneRelations =
        ownRelations(collObj.oneToOneRelations) ??
        supportedEDM4hepTypes[dataTypeName].oneToOneRelations ??
        [];
      const possibleOneToManyRelations =
        ownRelations(collObj.oneToManyRelations) ??
        supportedEDM4hepTypes[dataTypeName].oneToManyRelations ??
        [];
      const relationLinks = visObjects.datatypes[dataTypeName];

      const fromVisCollection = visObjects.datatypes[
        dataTypeName
      ].collection.filter((object) => object.collectionId === collObj.collID);
      if (!fromVisCollection) {
        continue;
      }

      // Load One To One Relations
      possibleOneToOneRelations.forEach((rel) => {
        if (!(rel.type in visObjects.datatypes)) {
          return;
        }

        for (const [index, object] of collObj.collection.entries()) {
          const fromObject = fromVisCollection[index];
          const toObject = objectFor(
            visObjects,
            rel.type,
            [object[rel.name]].flat()[0],
          );
          if (!fromObject || !toObject) continue;

          const linkType = linkTypes[rel.name];
          const link = new linkType(fromObject, toObject);
          fromObject.oneToOneRelations[rel.name] = link;
          (relationLinks.oneToOne[rel.name] ??= []).push(link);
        }
      });

      // Load One To Many Relations
      possibleOneToManyRelations.forEach((rel) => {
        // console.log(`rel.name: ${rel.name}, rel.type: ${rel.type}`);
        if (!(rel.type in visObjects.datatypes)) {
          return;
        }

        for (const [index, object] of collObj.collection.entries()) {
          const fromObject = fromVisCollection[index];
          if (!fromObject) continue;

          for (const relationElement of object[rel.name] ?? []) {
            const toObject = objectFor(visObjects, rel.type, relationElement);
            if (!toObject) continue;

            const linkType = linkTypes[rel.name];
            const link = new linkType(fromObject, toObject);
            (fromObject.oneToManyRelations[rel.name] ??= []).push(link);
            (relationLinks.oneToMany[rel.name] ??= []).push(link);
          }
        }
      });
    }
  }

  // Currently, all links are one-to-one
  for (const linkCollectionName of supportedLinkNames) {
    Object.values(eventData).forEach((element) => {
      if (element.collType === linkCollectionName) {
        const collection = element.collection;
        if (collection.length === 0) return;

        // console.log(`Loading link collection: ${linkCollectionName}`);
        // console.log(`  - size: ${collection.length}`);

        const { type: fromType, name: fromName } =
          supportedEDM4hepTypes[linkCollectionName].oneToOneRelations[0];
        const { type: toType, name: toName } =
          supportedEDM4hepTypes[linkCollectionName].oneToOneRelations[1];

        for (const associationElement of collection) {
          const fromObject = objectFor(
            visObjects,
            fromType,
            associationElement[fromName],
          );
          const toObject = objectFor(
            visObjects,
            toType,
            associationElement[toName],
          );
          if (!fromObject || !toObject) continue;

          const linkType = linkTypes[linkCollectionName];

          if (linkType) {
            const link = new linkType(
              fromObject,
              toObject,
              associationElement.weight,
            );
            visObjects.associations[linkCollectionName].push(link);
            fromObject.associations = {};
            fromObject.associations[linkCollectionName] = link;
            toObject.associations = {};
            toObject.associations[linkCollectionName] = link;
          }
        }
      }
    });
  }

  delete visObjects.byCollection;
  return visObjects;
}
