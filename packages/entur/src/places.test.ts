import { expect, test } from "bun:test";
import { searchPlaces } from "./places";

const OSLO_S = "NSR:StopPlace:59872";

test("searchPlaces finds Oslo S", async () => {
	const places = await searchPlaces("Oslo S", { limit: 20 });

	expect(places.map((place) => place.id)).toContain(OSLO_S);
}, 15_000);

test("lat between 59 & 60, lon between 10 & 11", async () => {
	const places = await searchPlaces("Oslo S", { limit: 20 });

	const entry = places.find((place) => place.id.includes(OSLO_S));

	const lat = entry?.coordinates.lat;
	const lon = entry?.coordinates.lon;

	expect(lat).toBeLessThanOrEqual(60);
	expect(lat).toBeGreaterThanOrEqual(59);

	expect(lon).toBeLessThanOrEqual(11);
	expect(lon).toBeGreaterThanOrEqual(10);
});

test("Limit is respected", async () => {
	const LIMIT = 3;
	const places = await searchPlaces("Bergen", { limit: LIMIT });

	expect(places.length).toBeLessThanOrEqual(LIMIT);
});

test("No results does not throw", async () => {
	const places = await searchPlaces("zzzzqqq");

	expect(places).toBeEmpty();
});

test("Default layers filter out POIs", async () => {
	const places = await searchPlaces("Oslo S", { limit: 20 });

	expect(places).not.toBeEmpty();
	expect(places.filter((place) => place.id.startsWith("OSM:"))).toBeEmpty();
});
