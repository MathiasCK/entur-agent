export type EnturErrorKind =
	| "http"
	| "network"
	| "timeout"
	| "invalid-response"
	| "graphql";

export class EnturError extends Error {
	readonly kind: EnturErrorKind;
	readonly status?: number;
	readonly retryAfterSeconds?: number;

	constructor(
		kind: EnturErrorKind,
		message: string,
		options?: {
			status?: number;
			retryAfterSeconds?: number;
			cause?: unknown;
		},
	) {
		super(message, { cause: options?.cause });

		this.name = "EnturError";
		this.kind = kind;
		this.status = options?.status;
		this.retryAfterSeconds = options?.retryAfterSeconds;
	}
}
