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
			? `Entur-oppslaget feilet (${error.kind}): ${error.message}`
			: `Uventet feil: ${String(error)}`;

	return { content: [{ type: "text" as const, text }], isError: true };
};

const clock = (iso: string) =>
	new Date(iso).toLocaleTimeString("no-NO", {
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
			"Slår opp norske holdeplasser på navn og returnerer NSR-id-er. " +
			"Kall denne FØRST — plan_trip tar id-er, ikke stedsnavn. " +
			"Returnerer kun holdeplasser, ikke adresser eller butikker.",
		inputSchema: {
			query: z
				.string()
				.min(1)
				.describe('Stedsnavn å søke etter, f.eks. "Oslo S" eller "Bergen".'),
			limit: z
				.number()
				.int()
				.min(1)
				.max(10)
				.optional()
				.describe("Maks antall treff. Standard 5."),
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
						text: `Ingen holdeplasser matchet "${query}".`,
					},
				],
			};
		}

		const text = places
			.map((place) => {
				const modes = place.transportModes.join(", ") || "ukjent";
				return `${place.id} — ${place.label} (${modes})`;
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
			"Planlegger en reise mellom to holdeplasser i Norge og returnerer " +
			"avgangstider, bytter, perronger og eventuelle avvik. " +
			"from og to MÅ være NSR-id-er fra search_places — kall den først. " +
			'Et stedsnavn som "Oslo S" gir tomt resultat uten feilmelding. ' +
			"Søket dekker alle transportmidler, så raskeste rute kan være med fly.",
		inputSchema: {
			from: z
				.string()
				.min(1)
				.describe(
					'Sted å dra fra. Må være NSR-id-er fra search_places, f.eks. "Oslo S" eller "Bergen" vil ikke returnere resultater',
				),
			to: z
				.string()
				.min(1)
				.describe(
					'Sted å dra til. Må være NSR-id-er fra search_places, f.eks. "Oslo S" eller "Bergen" vil ikke returnere resultater',
				),
			dateTime: z
				.string()
				.optional()
				.describe(
					"Ønsket avreisetidspunkt som ISO 8601, f.eks. 2026-12-09T08:00:00+01:00. Utelates for «nå».",
				),
			numTripPatterns: z
				.number()
				.int()
				.min(1)
				.max(5)
				.optional()
				.describe("Antall reisealternativer å returnere. Standard 3."),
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
						text: `Id'er må komme fra search_places.`,
					},
				],
			};
		}

		const text = trips
			.map((trip, index: number) => {
				const minutes = Math.round(trip.durationSeconds / 60);
				const walk =
					trip.walkDistanceMeters > 0
						? `, ${Math.round(trip.walkDistanceMeters)} m gange`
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
