import z from "zod";
import { enturFetch } from "./http";

const propertiesSchema = z.object({
	id: z.string().nonempty(),
	names: z.object({
		default: z.string(),
		display: z.string(),
		label: z.string().optional(),
	}),
	layer: z.string(),
	source: z.string(),
	address: z
		.object({
			locality: z.string().optional(),
			county: z.string().optional(),
		})
		.optional(),
	transportModes: z
		.array(
			z.object({
				mode: z.string(),
				subMode: z.string().optional(),
			}),
		)
		.optional(),
	stopPlaceTypes: z.array(z.string()).optional(),
	fareZones: z.array(z.string()).optional(),
	categories: z.array(z.string()).optional(),
	stopPlaceRole: z.string().optional(),
});

const geometrySchema = z.object({
	type: z.literal("Point"),
	coordinates: z.tuple([z.number(), z.number()]),
});

const featureSchema = z.object({
	type: z.literal("Feature"),
	geometry: geometrySchema,
	properties: propertiesSchema,
	bbox: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
});

const responseSchema = z.object({
	features: z.array(featureSchema),
});

export type EnturPlace = {
	id: string;
	name: string;
	label: string;
	layer: string;
	locality?: string;
	county?: string;
	coordinates: { lat: number; lon: number };
	transportModes: string[];
};

export const searchPlaces = async (
	query: string,
	options?: { limit?: number; layers?: string[] },
): Promise<EnturPlace[]> => {
	const res = await enturFetch("/geocoder/v3/autocomplete", responseSchema, {
		searchParams: {
			q: query,
			limit: options?.limit ?? 5,
			layers: options?.layers ?? ["stopPlace", "groupOfStopPlaces"],
		},
	});

	return res.features.map((p) => ({
		id: p.properties.id,
		name: p.properties.names.default,
		label: p.properties.names.display,
		layer: p.properties.layer,
		locality: p.properties.address?.locality,
		county: p.properties.address?.county,
		coordinates: {
			lat: p.geometry.coordinates[1],
			lon: p.geometry.coordinates[0],
		},
		transportModes: p.properties.transportModes?.map((m) => m.mode) ?? [],
	}));
};
