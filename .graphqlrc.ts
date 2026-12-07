// The single GraphQL config for the monorepo — lives at the root (not inside
// packages/entur) so it's discoverable from everywhere:
//   - The VS Code GraphQL extension walks UP from whichever file is open, so
//     the config must sit in an ancestor directory of every file that writes
//     a query. A config nested in packages/entur would not be found from an
//     app that later imports the package.
//   - `bun run codegen` (→ graphql-codegen) resolves its config the same way,
//     so this one file serves both.
//
// The schema is pulled live from Entur via introspection; ET-Client-Name is
// required on every request, including the introspection query.
const ET_CLIENT_NAME = process.env.ET_CLIENT_NAME ?? "mathiasck-entur-agent";

export default {
	schema: [
		{
			"https://api.entur.io/journey-planner/v3/graphql": {
				headers: { "ET-Client-Name": ET_CLIENT_NAME },
			},
		},
	],
	documents: ["packages/entur/src/**/*.ts", "!packages/entur/src/gql/**"],
	extensions: {
		codegen: {
			ignoreNoDocuments: true,
			generates: {
				"packages/entur/src/gql/": {
					preset: "client",
					presetConfig: { fragmentMasking: false },
					// documentMode: "string" emits TypedDocumentString instead of a
					// parsed DocumentNode, so queries go straight into a fetch body
					// without pulling in graphql's print().
					config: {
						documentMode: "string",
						// Entur's custom scalars. Unmapped ones generate as `unknown`,
						// which is deliberate — Duration and Coordinates are unverified,
						// and a wrong mapping is worse than a loud `unknown`.
						// Verified against the live schema: duration is Long (23700),
						// expectedStartTime is DateTime ("2026-12-08T08:25:00+01:00").
						scalars: {
							DateTime: "string",
							Date: "string",
							LocalTime: "string",
							Time: "string",
							Long: "number",
							Cost: "number",
							DoubleFunction: "number",
						},
					},
				},
			},
		},
	},
};
