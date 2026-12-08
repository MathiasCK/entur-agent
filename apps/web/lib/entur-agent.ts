import { google } from "@ai-sdk/google";
import { planTrip, searchPlaces } from "@entur-agent/client";
import { type InferAgentUIMessage, isStepCount, ToolLoopAgent, tool } from "ai";
import z from "zod";

export const agent = new ToolLoopAgent({
	model: google("gemini-3.8-flash"),
	maxRetries: 1,
	timeout: 30_000,
	providerOptions: {
		google: { thinkingConfig: { thinkingLevel: "low" } },
	},
	tools: {
		searchPlaces: tool({
			description:
				"Looks up Norwegian stop places by name and returns NSR ids. " +
				"Call this FIRST — planTrip takes ids, not place names. " +
				"Returns stop places only, not addresses or points of interest.",
			inputSchema: z.object({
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
			}),
			execute: async ({ query, limit }) => {
				return searchPlaces(query, { limit });
			},
		}),
		planTrip: tool({
			description:
				"Plans a journey between two Norwegian stop places and returns " +
				"departure times, transfers, platforms and any service deviations. " +
				"from and to MUST be NSR ids from searchPlaces — call it first. " +
				'A place name such as "Oslo S" returns an empty result with no error. ' +
				"The search covers every transport mode, so the fastest route may be a flight.",
			inputSchema: z.object({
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
