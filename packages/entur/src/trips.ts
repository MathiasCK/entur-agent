import z from "zod";
import { graphql } from "./gql";
import { enturGraphql } from "./http";

const tripsQuery = graphql(`#graphql
   query PlanTrip($from: String!, $to: String!, $dateTime: DateTime, $num: Int) {
  trip(
    from: { place: $from }
    to: { place: $to }
    dateTime: $dateTime
    numTripPatterns: $num
  ) {
    tripPatterns {
      expectedStartTime
      expectedEndTime
      duration
      walkDistance
      legs {
        mode
        distance
        aimedStartTime
        expectedStartTime
        aimedEndTime
        expectedEndTime
        realtime
        fromPlace { name quay { publicCode } }
        toPlace   { name quay { publicCode } }
        line      { publicCode name }
        authority { name }
        situations {
          id
          severity
          summary     { value language }
          description { value language }
        }
      }
    }
  }
}
`);

const situationSchema = z.object({
	id: z.string(),
	severity: z.string().nullable(),
	summary: z.array(
		z.object({ value: z.string(), language: z.string().nullable() }),
	),
	description: z.array(
		z.object({ value: z.string(), language: z.string().nullable() }),
	),
});

const placeSchema = z.object({
	name: z.string().nullable(),
	quay: z.object({ publicCode: z.string().nullable() }).nullable(),
});

const legSchema = z.object({
	mode: z.string(),
	distance: z.number(),
	realtime: z.boolean(),
	aimedStartTime: z.string(),
	expectedStartTime: z.string(),
	aimedEndTime: z.string(),
	expectedEndTime: z.string(),
	fromPlace: placeSchema,
	toPlace: placeSchema,
	line: z
		.object({ publicCode: z.string().nullable(), name: z.string().nullable() })
		.nullable(),
	authority: z.object({ name: z.string() }).nullable(),
	situations: z.array(situationSchema),
});

const tripPatternSchema = z.object({
	expectedStartTime: z.string(),
	expectedEndTime: z.string(),
	walkDistance: z.number().nullable(),
	duration: z.number().nullable(),
	legs: z.array(legSchema),
});

const tripsSchema = z.object({
	trip: z.object({ tripPatterns: z.array(tripPatternSchema) }),
});

export type TripPattern = {
	startTime: string;
	endTime: string;
	durationSeconds: number;
	walkDistanceMeters: number;
	legs: {
		mode: string;
		line?: string;
		lineName?: string;
		operator?: string;
		from: { name: string; platform?: string };
		to: { name: string; platform?: string };
		aimedStartTime: string;
		expectedStartTime: string;
		expectedEndTime: string;
		realtime: boolean;
		delayMinutes: number;
		distanceMeters: number;
		situations: {
			id: string;
			severity?: string;
			summary: string;
			description: string;
		}[];
	}[];
};

const pickText = (
	texts: { value: string; language: string | null }[],
): string => {
	const noValue = texts.find((v) => v.language === "no")?.value;

	return noValue ?? texts.at(0)?.value ?? "";
};

const delayMinutes = (aimed: string, expected: string) => {
	return Math.round(
		(new Date(expected).getTime() - new Date(aimed).getTime()) / 60000,
	);
};

export const planTrip = async (params: {
	from: string;
	to: string;
	dateTime?: Date;
	numTripPatterns?: number;
}): Promise<TripPattern[]> => {
	const { to, from, dateTime, numTripPatterns } = params;

	const res = await enturGraphql(
		tripsQuery,
		{
			from,
			to,
			dateTime: dateTime?.toISOString(),
			num: numTripPatterns ?? 3,
		},
		tripsSchema,
	);
	return res.trip.tripPatterns.map((t) => ({
		startTime: t.expectedStartTime,
		endTime: t.expectedEndTime,
		durationSeconds: t.duration ?? 0,
		walkDistanceMeters: t.walkDistance ?? 0,
		legs: t.legs.map((l) => ({
			mode: l.mode,
			line: l.line?.publicCode ?? undefined,
			lineName: l.line?.name ?? undefined,
			operator: l.authority?.name,
			from: {
				name: l.fromPlace.name ?? "Ukjent",
				platform: l.fromPlace.quay?.publicCode || undefined,
			},
			to: {
				name: l.toPlace.name ?? "Ukjent",
				platform: l.toPlace.quay?.publicCode || undefined,
			},
			aimedStartTime: l.aimedStartTime,
			expectedStartTime: l.expectedStartTime,
			expectedEndTime: l.expectedEndTime,
			realtime: l.realtime,
			delayMinutes: delayMinutes(l.aimedStartTime, l.expectedStartTime),
			distanceMeters: l.distance,
			situations: l.situations.map((s) => ({
				id: s.id,
				severity: s.severity ?? undefined,
				summary: pickText(s.summary),
				description: pickText(s.description),
			})),
		})),
	}));
};
