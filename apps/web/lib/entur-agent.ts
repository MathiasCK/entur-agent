import { google } from "@ai-sdk/google";
import { planTrip, searchPlaces } from "@entur-agent/client";
import { type InferAgentUIMessage, isStepCount, ToolLoopAgent, tool } from "ai";
import z from "zod";

export const agent = new ToolLoopAgent({
	model: google("gemini-3.8-flash"),
	providerOptions: {
		google: { thinkingConfig: { thinkingLevel: "low" } },
	},
	tools: {
		searchPlaces: tool({
			description:
				"Slår opp norske holdeplasser på navn og returnerer NSR-id-er. " +
				"Kall denne FØRST — planTrip tar id-er, ikke stedsnavn. " +
				"Returnerer kun holdeplasser, ikke adresser eller butikker.",
			inputSchema: z.object({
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
			}),
			execute: async ({ query, limit }) => {
				return searchPlaces(query, { limit });
			},
		}),
		planTrip: tool({
			description:
				"Planlegger en reise mellom to holdeplasser i Norge og returnerer " +
				"avgangstider, bytter, perronger og eventuelle avvik. " +
				"from og to MÅ være NSR-id-er fra searchPlaces — kall den først. " +
				'Et stedsnavn som "Oslo S" gir tomt resultat uten feilmelding. ' +
				"Søket dekker alle transportmidler, så raskeste rute kan være med fly.",
			inputSchema: z.object({
				from: z
					.string()
					.min(1)
					.describe(
						'Sted å dra fra. Må være NSR-id-er fra searchPlaces, f.eks. "Oslo S" eller "Bergen" vil ikke returnere resultater',
					),
				to: z
					.string()
					.min(1)
					.describe(
						'Sted å dra til. Må være NSR-id-er fra searchPlaces, f.eks. "Oslo S" eller "Bergen" vil ikke returnere resultater',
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
			}),
			execute: async ({ from, to, dateTime, numTripPatterns }) => {
				return await planTrip({
					from,
					to,
					dateTime: dateTime ? new Date(dateTime) : undefined,
					numTripPatterns,
				});
			},
		}),
	},
	stopWhen: isStepCount(5),
});

export type Agent = typeof agent;

export type AgentUIMessage = InferAgentUIMessage<Agent>;
