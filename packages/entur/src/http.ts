import { tryCatch } from "@mckio/utils";
import type { ZodType } from "zod";
import z from "zod";
import { EnturError } from "./errors";

const BASE_URL = "https://api.entur.io";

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

	const timeoutMs = options?.timeoutMs ?? 10_000;

	const [response, error] = await tryCatch(
		fetch(url, {
			headers: {
				"ET-Client-Name": getEtClientName(),
				Accept: "application/json",
			},
			signal: AbortSignal.timeout(timeoutMs),
		}),
	);

	if (error) {
		if (error instanceof Error && error.name === "TimeoutError") {
			throw new EnturError(
				"timeout",
				`Entur request to ${url.pathname} timed out after ${timeoutMs}ms`,
				{ cause: error },
			);
		}

		throw new EnturError(
			"network",
			`Entur request to ${url.pathname} failed before a response was received`,
			{ cause: error },
		);
	}

	if (!response.ok) {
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
			`Entur responded ${response.status} ${response.statusText} for ${url.pathname}${suffix}`,
			{
				status: response.status,
			},
		);
	}

	const [body, bodyError] = await tryCatch(response.json());

	if (bodyError) {
		throw new EnturError(
			"invalid-response",
			`Entur returned a body that is not valid JSON for ${url.pathname}`,
			{ cause: bodyError },
		);
	}

	const result = schema.safeParse(body);

	if (!result.success) {
		throw new EnturError("invalid-response", z.prettifyError(result.error));
	}

	return result.data;
};
