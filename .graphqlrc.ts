// The single GraphQL config for the monorepo — lives at the root (not inside
// packages/client) so it's discoverable from everywhere:
//   - The VS Code GraphQL extension walks UP from whichever file is open, so
//     the config must sit in an ancestor directory of every file that writes
//     a query.
//   - `bun run codegen` (→ graphql-codegen) resolves its config the same way,
//     so this one file serves both.
//
// The schema is pulled live from Entur via introspection; ET-Client-Name is
// required on every request, including the introspection query.

// Entur's custom scalars. Duration and Coordinates are deliberately left out:
// they are unverified, and a wrong mapping is worse than a loud `unknown`.
// Verified against the live schema — duration is Long (23700),
// expectedStartTime is DateTime ("2026-12-08T08:25:00+01:00").
const SCALARS = {
	DateTime: "string",
	Date: "string",
	LocalTime: "string",
	Time: "string",
	Long: "number",
	Cost: "number",
	DoubleFunction: "number",
};

const ET_CLIENT_NAME = process.env.ET_CLIENT_NAME ?? "mathiasck-entur-agent";

export default {
	schema: [
		{
			"https://api.entur.io/journey-planner/v3/graphql": {
				headers: { "ET-Client-Name": ET_CLIENT_NAME },
			},
		},
	],
	documents: ["packages/client/src/**/*.ts", "!packages/client/src/gql/**"],
	extensions: {
		codegen: {
			ignoreNoDocuments: true,
			generates: {
				// documentMode "string" emits TypedDocumentString, so a query goes
				// straight into a fetch body without graphql's print().
				"packages/client/src/gql/": {
					preset: "client",
					presetConfig: { fragmentMasking: false },
					config: { documentMode: "string", scalars: SCALARS },
				},
			},
		},
	},
};
