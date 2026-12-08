import { createAgentUIStreamResponse } from "ai";
import { type AgentUIMessage, agent } from "~/lib/entur-agent";

export const POST = async (request: Request) => {
	const { messages }: { messages: AgentUIMessage[] } = await request.json();

	return createAgentUIStreamResponse({
		agent,
		uiMessages: messages,
	});
};
