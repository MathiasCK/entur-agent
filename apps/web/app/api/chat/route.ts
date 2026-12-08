import {
	convertToModelMessages,
	createUIMessageStreamResponse,
	toUIMessageStream,
} from "ai";
import { type AgentUIMessage, agent } from "~/lib/entur-agent";
import { logger } from "~/lib/logger";

export const POST = async (request: Request) => {
	const { messages }: { messages: AgentUIMessage[] } = await request.json();

	const log = logger.child({ requestId: crypto.randomUUID() });
	const startedAt = Date.now();

	log.info("Chat request received", { messageCount: messages.length });

	const result = await agent.stream({
		messages: await convertToModelMessages(messages),

		onToolExecutionStart: ({ callId, toolCall }) => {
			log.info("Tool call started", {
				callId,
				toolName: toolCall.toolName,
				input: toolCall.input,
			});
		},

		onToolExecutionEnd: ({ callId, toolCall, toolExecutionMs, toolOutput }) => {
			const failed = "error" in toolOutput;
			const output = "output" in toolOutput ? toolOutput.output : undefined;

			const context = {
				callId,
				toolName: toolCall.toolName,
				durationMs: toolExecutionMs,
				resultCount: Array.isArray(output) ? output.length : undefined,
			};

			if (failed) {
				log.error("Tool call failed", {
					...context,
					error: String(toolOutput.error),
				});

				return;
			}

			log.info("Tool call finished", context);
		},

		onFinish: ({ finishReason, totalUsage, steps }) => {
			log.info("Chat request finished", {
				finishReason,
				steps: steps.length,
				durationMs: Date.now() - startedAt,
				inputTokens: totalUsage?.inputTokens,
				outputTokens: totalUsage?.outputTokens,
				totalTokens: totalUsage?.totalTokens,
			});
		},
	});

	return createUIMessageStreamResponse({
		stream: toUIMessageStream({
			stream: result.stream,
			onError: (error) => {
				log.error("Stream failed", { error: String(error) });

				return error instanceof Error ? error.message : String(error);
			},
		}),
	});
};
