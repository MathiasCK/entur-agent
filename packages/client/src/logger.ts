import { createLogger } from "@mckio/utils/logger";

export const logger = createLogger({
	service: "entur-client",
	level: process.env.LOG_LEVEL ?? "info",
});
