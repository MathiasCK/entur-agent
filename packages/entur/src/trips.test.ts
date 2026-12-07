import { expect, test } from "bun:test";
import { tryCatch } from "@mckio/utils";
import z from "zod";
import { EnturError } from "./errors";
import { TypedDocumentString } from "./gql/graphql";
import { enturGraphql } from "./http";
import { planTrip } from "./trips";

const OSLO = "NSR:StopPlace:59872";
const BERGEN = "NSR:StopPlace:548";
const REIMEGREND = "NSR:StopPlace:42";

const tomorrowMorning = () => {
	const date = new Date();

	date.setDate(date.getDate() + 1);
	date.setHours(8, 0, 0, 0);

	return date;
};

test("Oslo S -> Bergen returns at least one journey whose first leg has an operator", async () => {
	const trips = await planTrip({
		from: OSLO,
		to: BERGEN,
		dateTime: tomorrowMorning(),
	});

	expect(trips.length).toBeGreaterThanOrEqual(1);
	expect(trips.at(0)?.legs.at(0)?.operator).toBeString();
}, 15_000);

test("numTripPatterns caps the number of journeys", async () => {
	const trips = await planTrip({
		from: OSLO,
		to: BERGEN,
		dateTime: tomorrowMorning(),
		numTripPatterns: 2,
	});

	expect(trips.length).toBeLessThanOrEqual(2);
	expect(trips).not.toBeEmpty();
}, 15_000);

test("An unknown stop place returns no journeys instead of throwing", async () => {
	const trips = await planTrip({
		from: "NSR:StopPlace:99999999",
		to: BERGEN,
	});

	expect(trips).toBeEmpty();
}, 15_000);

test("Walk legs carry no line or operator", async () => {
	const trips = await planTrip({
		from: OSLO,
		to: REIMEGREND,
		dateTime: tomorrowMorning(),
	});

	const walkLegs = trips
		.flatMap((trip) => trip.legs)
		.filter((leg) => leg.mode === "foot");

	expect(walkLegs).not.toBeEmpty();

	for (const leg of walkLegs) {
		expect(leg.line).toBeUndefined();
		expect(leg.lineName).toBeUndefined();
		expect(leg.operator).toBeUndefined();
	}
}, 15_000);

test("enturGraphql throws a graphql error for an unknown field", async () => {
	const bogusDocument = new TypedDocumentString<unknown, Record<string, never>>(
		"query Bogus { tullefelt }",
	);

	const [, error] = await tryCatch(
		enturGraphql(bogusDocument, {}, z.unknown()),
	);

	expect(error).toBeInstanceOf(EnturError);

	if (!(error instanceof EnturError)) return;

	expect(error.kind).toBe("graphql");
	expect(error.message).toContain("tullefelt");
}, 15_000);
