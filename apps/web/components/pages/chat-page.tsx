"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, getToolName, isToolUIPart } from "ai";
import { Check, Loader2, Send, TriangleAlert, Wrench } from "lucide-react";
import { type FormEvent, Suspense, useState } from "react";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { PageHeader, PageHeaderSkeleton } from "~/components/ui/page-header";
import { Skeleton } from "~/components/ui/skeleton";
import type { AgentUIMessage } from "~/lib/entur-agent";

const TITLE = "Reiseassistent";
const DESCRIPTION =
	"Spør om avganger, bytter og avvik i norsk kollektivtrafikk.";

export const ChatPageSkeleton = () => (
	<main className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 md:p-8">
		<PageHeaderSkeleton title={TITLE} description={DESCRIPTION} />

		<Card className="flex flex-col overflow-hidden">
			<CardContent className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto p-4">
				<div className="ml-auto max-w-[80%] rounded-lg bg-primary/10 px-3 py-2">
					<Skeleton fitContent>
						<p className="text-sm">Når går neste tog til Bergen?</p>
					</Skeleton>
				</div>
				<div className="mr-auto max-w-[80%] rounded-lg bg-muted px-3 py-2">
					<Skeleton fitContent>
						<p className="text-sm">Lorem ipsum dolor sit amet consectetur.</p>
					</Skeleton>
				</div>
			</CardContent>
		</Card>

		<div className="flex gap-2">
			<Skeleton className="h-9 flex-1 rounded-md" />
			<Skeleton className="size-9 rounded-md" />
		</div>
	</main>
);

const ToolTrace = ({
	name,
	state,
	input,
}: {
	name: string;
	state: string;
	input: unknown;
}) => {
	const done = state === "output-available";
	const failed = state === "output-error" || state === "output-denied";

	return (
		<div className="flex items-center gap-2 rounded-md border bg-muted/40 px-2.5 py-1.5 font-mono text-muted-foreground text-xs">
			{failed ? (
				<TriangleAlert className="size-3.5 shrink-0 text-destructive" />
			) : done ? (
				<Check className="size-3.5 shrink-0" />
			) : (
				<Loader2 className="size-3.5 shrink-0 animate-spin" />
			)}
			<Wrench className="size-3.5 shrink-0" />
			<span className="font-medium text-foreground">{name}</span>
			{input ? (
				<span className="truncate">
					{Object.entries(input as Record<string, unknown>)
						.map(([key, value]) => `${key}=${String(value)}`)
						.join("  ")}
				</span>
			) : null}
		</div>
	);
};

const UnsuspendedChatPage = () => {
	const [input, setInput] = useState("");
	const { messages, sendMessage, status, error } = useChat<AgentUIMessage>({
		transport: new DefaultChatTransport({ api: "/api/chat" }),
	});

	const busy = status === "submitted" || status === "streaming";

	const onSubmit = (event: FormEvent) => {
		event.preventDefault();
		if (!input.trim() || status !== "ready") return;
		sendMessage({ text: input });
		setInput("");
	};

	return (
		<main className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 md:p-8">
			<PageHeader title={TITLE} description={DESCRIPTION} />

			<Card className="flex flex-col overflow-hidden">
				<CardContent className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto p-4">
					{messages.length === 0 ? (
						<p className="py-8 text-center text-muted-foreground text-sm">
							Prøv «Når går neste tog fra Oslo S til Trondheim, og er det noen
							avvik?»
						</p>
					) : null}

					{messages.map((message) => (
						<div
							key={message.id}
							className={
								message.role === "user"
									? "ml-auto max-w-[80%] rounded-lg bg-primary/10 px-3 py-2"
									: "mr-auto flex max-w-[90%] flex-col gap-2"
							}
						>
							{message.parts.map((part, index) => {
								if (part.type === "text") {
									return (
										<p key={index} className="whitespace-pre-wrap text-sm">
											{part.text}
										</p>
									);
								}

								if (isToolUIPart(part)) {
									return (
										<ToolTrace
											key={part.toolCallId}
											name={getToolName(part)}
											state={part.state}
											input={part.input}
										/>
									);
								}

								return null;
							})}
						</div>
					))}

					{busy ? (
						<Loader2 className="size-4 animate-spin text-muted-foreground" />
					) : null}

					{error ? (
						<p className="text-destructive text-sm">
							Noe gikk galt: {error.message}
						</p>
					) : null}
				</CardContent>
			</Card>

			<form onSubmit={onSubmit} className="flex gap-2">
				<Input
					value={input}
					onChange={(event) => setInput(event.target.value)}
					placeholder="Hvor skal du?"
					disabled={status !== "ready"}
				/>
				<Button
					type="submit"
					size="icon"
					disabled={status !== "ready" || !input.trim()}
				>
					<Send className="size-4" />
				</Button>
			</form>
		</main>
	);
};

export const ChatPage = () => (
	<Suspense fallback={<ChatPageSkeleton />}>
		<UnsuspendedChatPage />
	</Suspense>
);
