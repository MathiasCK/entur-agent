import { createLogger } from "@mckio/utils/logger";

export const logger = createLogger({
	service: "entur-agent-web",
	level: process.env.LOG_LEVEL ?? "info",
});
