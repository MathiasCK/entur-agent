/* eslint-disable */
import * as types from './graphql';



/**
 * Map of all GraphQL operations in the project.
 *
 * This map has several performance disadvantages:
 * 1. It is not tree-shakeable, so it will include all operations in the project.
 * 2. It is not minifiable, so the string of a GraphQL query will be multiple times inside the bundle.
 * 3. It does not support dead code elimination, so it will add unused operations.
 *
 * Therefore it is highly recommended to use the babel or swc plugin for production.
 * Learn more about it here: https://the-guild.dev/graphql/codegen/plugins/presets/preset-client#reducing-bundle-size
 */
type Documents = {
    "#graphql\n   query PlanTrip($from: String!, $to: String!, $dateTime: DateTime, $num: Int) {\n  trip(\n    from: { place: $from }\n    to: { place: $to }\n    dateTime: $dateTime\n    numTripPatterns: $num\n  ) {\n    tripPatterns {\n      expectedStartTime\n      expectedEndTime\n      duration\n      walkDistance\n      legs {\n        mode\n        distance\n        aimedStartTime\n        expectedStartTime\n        aimedEndTime\n        expectedEndTime\n        realtime\n        fromPlace { name quay { publicCode } }\n        toPlace   { name quay { publicCode } }\n        line      { publicCode name }\n        authority { name }\n        situations {\n          id\n          severity\n          summary     { value language }\n          description { value language }\n        }\n      }\n    }\n  }\n}\n": typeof types.PlanTripDocument,
};
const documents: Documents = {
    "#graphql\n   query PlanTrip($from: String!, $to: String!, $dateTime: DateTime, $num: Int) {\n  trip(\n    from: { place: $from }\n    to: { place: $to }\n    dateTime: $dateTime\n    numTripPatterns: $num\n  ) {\n    tripPatterns {\n      expectedStartTime\n      expectedEndTime\n      duration\n      walkDistance\n      legs {\n        mode\n        distance\n        aimedStartTime\n        expectedStartTime\n        aimedEndTime\n        expectedEndTime\n        realtime\n        fromPlace { name quay { publicCode } }\n        toPlace   { name quay { publicCode } }\n        line      { publicCode name }\n        authority { name }\n        situations {\n          id\n          severity\n          summary     { value language }\n          description { value language }\n        }\n      }\n    }\n  }\n}\n": types.PlanTripDocument,
};

/**
 * The graphql function is used to parse GraphQL queries into a document that can be used by GraphQL clients.
 */
export function graphql(source: "#graphql\n   query PlanTrip($from: String!, $to: String!, $dateTime: DateTime, $num: Int) {\n  trip(\n    from: { place: $from }\n    to: { place: $to }\n    dateTime: $dateTime\n    numTripPatterns: $num\n  ) {\n    tripPatterns {\n      expectedStartTime\n      expectedEndTime\n      duration\n      walkDistance\n      legs {\n        mode\n        distance\n        aimedStartTime\n        expectedStartTime\n        aimedEndTime\n        expectedEndTime\n        realtime\n        fromPlace { name quay { publicCode } }\n        toPlace   { name quay { publicCode } }\n        line      { publicCode name }\n        authority { name }\n        situations {\n          id\n          severity\n          summary     { value language }\n          description { value language }\n        }\n      }\n    }\n  }\n}\n"): typeof import('./graphql').PlanTripDocument;


export function graphql(source: string) {
  return (documents as any)[source] ?? {};
}
