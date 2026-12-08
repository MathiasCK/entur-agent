import {
	EnturError,
	planTrip,
	searchPlaces,
	type TripPattern,
} from "@entur-agent/client";
import { tryCatch } from "@mckio/utils";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import z from "zod";

const server = new McpServer({ name: "entur-agent", version: "0.1.0" });

const toErrorResult = (error: unknown) => {
	const text =
		error instanceof EnturError
			? `Entur lookup failed (${error.kind}): ${error.message}`
			: `Unexpected error: ${String(error)}`;

	return { content: [{ type: "text" as const, text }], isError: true };
};

const clock = (iso: string) =>
	new Date(iso).toLocaleTimeString("en-GB", {
		hour: "2-digit",
		minute: "2-digit",
	});

const formatLeg = (leg: TripPattern["legs"][number]) => {
	const line = [leg.line, leg.operator].filter(Boolean).join(" ");
	const from = leg.from.platform
		? `${leg.from.name} (spor ${leg.from.platform})`
		: leg.from.name;
	const to = leg.to.platform
		? `${leg.to.name} (spor ${leg.to.platform})`
		: leg.to.name;
	const delay =
		leg.delayMinutes === 0
			? ""
			: ` [${leg.delayMinutes > 0 ? "+" : ""}${leg.delayMinutes} min]`;
	const label = line ? `${leg.mode} ${line}` : leg.mode;

	return `  ${clock(leg.expectedStartTime)} ${label}: ${from} → ${to}${delay}`;
};

server.registerTool(
	"search_places",
	{
		title: "Search places",
		description:
			"Looks up Norwegian stop places by name and returns NSR ids. " +
			"Call this FIRST — plan_trip takes ids, not place names. " +
			"Returns stop places only, not addresses or points of interest.",
		inputSchema: {
			query: z
				.string()
				.min(1)
				.describe('Place name to search for, e.g. "Oslo S" or "Bergen".'),
			limit: z
				.number()
				.int()
				.min(1)
				.max(10)
				.optional()
				.describe("Maximum number of matches. Defaults to 5."),
		},
	},
	async ({ limit, query }) => {
		const [places, error] = await tryCatch(searchPlaces(query, { limit }));

		if (error) {
			return toErrorResult(error);
		}

		if (places.length === 0) {
			return {
				content: [
					{
						type: "text" as const,
						text: `No stop places matched "${query}".`,
					},
				],
			};
		}

		const text = places
			.map((place) => {
				const modes = place.transportModes.join(", ");
				return modes
					? `${place.id} — ${place.label} (${modes})`
					: `${place.id} — ${place.label}`;
			})
			.join("\n");

		return { content: [{ type: "text" as const, text }] };
	},
);

server.registerTool(
	"plan_trip",
	{
		title: "Plan trip",
		description:
			"Plans a journey between two Norwegian stop places and returns " +
			"departure times, transfers, platforms and any service deviations. " +
			"from and to MUST be NSR ids from search_places — call it first. " +
			'A place name such as "Oslo S" returns an empty result with no error. ' +
			"The search covers every transport mode, so the fastest route may be a flight.",
		inputSchema: {
			from: z
				.string()
				.min(1)
				.describe(
					'Origin. Must be an NSR id from search_places — a place name such as "Oslo S" returns no results.',
				),
			to: z
				.string()
				.min(1)
				.describe(
					'Destination. Must be an NSR id from search_places — a place name such as "Bergen" returns no results.',
				),
			dateTime: z
				.string()
				.optional()
				.describe(
					"Preferred departure time as ISO 8601, e.g. 2026-12-09T08:00:00+01:00. Omit for now.",
				),
			numTripPatterns: z
				.number()
				.int()
				.min(1)
				.max(5)
				.optional()
				.describe("Number of journey alternatives to return. Defaults to 3."),
		},
	},
	async ({ from, to, dateTime, numTripPatterns }) => {
		const [trips, error] = await tryCatch(
			planTrip({
				from,
				to,
				dateTime: dateTime ? new Date(dateTime) : undefined,
				numTripPatterns,
			}),
		);

		if (error) {
			return toErrorResult(error);
		}

		if (trips.length === 0) {
			return {
				content: [
					{
						type: "text" as const,
						text: "No journeys found. Check that from and to are NSR ids from search_places — place names return an empty result.",
					},
				],
			};
		}

		const text = trips
			.map((trip, index: number) => {
				const minutes = Math.round(trip.durationSeconds / 60);
				const walk =
					trip.walkDistanceMeters > 0
						? `, ${Math.round(trip.walkDistanceMeters)} m walking`
						: "";
				const header = `${index + 1}. ${clock(trip.startTime)} → ${clock(trip.endTime)} (${minutes} min${walk})`;
				const situations = trip.legs
					.flatMap((leg) => leg.situations.map((s) => `  ⚠ ${s.summary}`))
					.filter((text, i, all) => all.indexOf(text) === i);

				return [header, ...trip.legs.map(formatLeg), ...situations].join("\n");
			})
			.join("\n\n");

		return { content: [{ type: "text" as const, text }] };
	},
);

const transport = new StdioServerTransport();

await server.connect(transport);
