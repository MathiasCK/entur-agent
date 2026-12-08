import { tryCatch } from "@mckio/utils";
import type { ZodType } from "zod";
import z from "zod";
import { EnturError } from "./errors";
import type { TypedDocumentString } from "./gql/graphql";
import { logger } from "./logger";

const BASE_URL = "https://api.entur.io";

const GRAPHQL_PATH = "/journey-planner/v3/graphql";

const getEtClientName = () =>
	process.env.ET_CLIENT_NAME ?? "mathiasck-entur-agent";

const readErrorBody = async (response: Response) => {
	const [text] = await tryCatch(response.text());

	return (text ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
};

const parseRetryAfter = (header: string | null) => {
	if (!header) return undefined;

	const seconds = Number.parseInt(header, 10);

	return Number.isNaN(seconds) ? undefined : seconds;
};

const enturRequest = async (
	url: string | URL,
	init?: Omit<RequestInit, "signal">,
	timeoutMs?: number,
): Promise<unknown> => {
	const { headers, ...rest } = init ?? {};
	const method = rest.method ?? "GET";
	const path = url instanceof URL ? url.pathname : url;
	const startedAt = Date.now();

	const [response, error] = await tryCatch(
		fetch(url, {
			headers: {
				"ET-Client-Name": getEtClientName(),
				Accept: "application/json",
				...headers,
			},
			signal: AbortSignal.timeout(timeoutMs ?? 10_000),
			...rest,
		}),
	);

	if (error) {
		const durationMs = Date.now() - startedAt;

		logger.error("Entur request failed before a response", {
			method,
			path,
			durationMs,
			reason:
				error instanceof Error && error.name === "TimeoutError"
					? "timeout"
					: "network",
		});

		if (error instanceof Error && error.name === "TimeoutError") {
			throw new EnturError(
				"timeout",
				`Entur request to ${url} timed out after ${timeoutMs}ms`,
				{ cause: error },
			);
		}

		throw new EnturError(
			"network",
			`Entur request to ${url} failed before a response was received`,
			{ cause: error },
		);
	}

	if (!response.ok) {
		logger.warn("Entur returned a non-2xx response", {
			method,
			path,
			status: response.status,
			durationMs: Date.now() - startedAt,
		});

		const body = await readErrorBody(response);
		const suffix = body ? `: ${body}` : "";

		if (response.status === 429) {
			const retryAfterSeconds = parseRetryAfter(
				response.headers.get("retry-after"),
			);

			throw new EnturError(
				"http",
				`Entur rate limited the request (429)${retryAfterSeconds === undefined ? "" : `, retry after ${retryAfterSeconds}s`}${suffix}`,
				{
					status: response.status,
					retryAfterSeconds,
				},
			);
		}

		throw new EnturError(
			"http",
			`Entur responded ${response.status} ${response.statusText} for ${url}${suffix}`,
			{
				status: response.status,
			},
		);
	}

	logger.debug("Entur request completed", {
		method,
		path,
		status: response.status,
		durationMs: Date.now() - startedAt,
	});

	const [body, bodyError] = await tryCatch(response.json());

	if (bodyError) {
		throw new EnturError(
			"invalid-response",
			`Entur returned a body that is not valid JSON for ${url}`,
			{ cause: bodyError },
		);
	}

	return body;
};

export const enturFetch = async <Schema extends ZodType>(
	path: string,
	schema: Schema,
	options?: {
		searchParams?: Record<string, string | number | string[] | undefined>;
		timeoutMs?: number;
	},
): Promise<z.infer<Schema>> => {
	const url = new URL(path, BASE_URL);

	for (const [key, value] of Object.entries(options?.searchParams ?? {})) {
		if (value === undefined) continue;

		if (Array.isArray(value)) {
			url.searchParams.append(key, value.join(", "));
			continue;
		}

		url.searchParams.append(key, String(value));
	}

	const body = await enturRequest(url, {}, options?.timeoutMs);

	const { error, success, data } = schema.safeParse(body);

	if (!success) {
		throw new EnturError("invalid-response", z.prettifyError(error));
	}

	return data;
};

const envelopeSchema = z.object({
	data: z.unknown(),
	errors: z.array(z.object({ message: z.string() })).optional(),
});

export const enturGraphql = async <Result, Variables, Schema extends ZodType>(
	document: TypedDocumentString<Result, Variables>,
	variables: Variables,
	schema: Schema,
	options?: { timeoutMs?: number },
): Promise<z.infer<Schema>> => {
	const response = await enturRequest(
		`${BASE_URL}${GRAPHQL_PATH}`,
		{
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ query: document.toString(), variables }),
		},
		options?.timeoutMs,
	);

	const parsedEnvelope = envelopeSchema.safeParse(response);

	if (parsedEnvelope.error) {
		throw new EnturError(
			"invalid-response",
			`Entur returned JSON that is not a GraphQL response for ${GRAPHQL_PATH}`,
		);
	}

	if (parsedEnvelope.data.errors && parsedEnvelope.data.errors.length > 0) {
		throw new EnturError(
			"graphql",
			parsedEnvelope.data.errors.map((e) => e.message).join("; "),
		);
	}

	const result = schema.safeParse(parsedEnvelope.data.data);

	if (result.error) {
		throw new EnturError(
			"invalid-response",
			`Entur returned data that does not match the expected shape for ${GRAPHQL_PATH}:\n${z.prettifyError(result.error)}`,
		);
	}

	return result.data;
};
