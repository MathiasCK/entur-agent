"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, getToolName, isToolUIPart } from "ai";
import {
	ArrowUp,
	Check,
	Loader2,
	Square,
	TrainFront,
	TriangleAlert,
	Wrench,
} from "lucide-react";
import {
	type FormEvent,
	type PropsWithChildren,
	Suspense,
	useEffect,
	useRef,
	useState,
} from "react";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Skeleton } from "~/components/ui/skeleton";
import type { AgentUIMessage } from "~/lib/entur-agent";

const SUGGESTIONS = [
	"Når går neste tog fra Oslo S til Trondheim?",
	"Hvordan kommer jeg meg fra Bergen til Stavanger i morgen tidlig?",
	"Er det avvik på Dovrebanen nå?",
];

const Shell = ({ children }: PropsWithChildren) => (
	<div className="flex h-dvh flex-col bg-background">
		<header className="border-b">
			<div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 py-3">
				<div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
					<TrainFront className="size-4" />
				</div>
				<div className="flex-1">
					<h1 className="font-semibold text-sm leading-tight tracking-tight">
						Reiseassistent
					</h1>
					<p className="text-muted-foreground text-xs">
						Avganger, bytter og avvik i norsk kollektivtrafikk
					</p>
				</div>
				<Badge variant="secondary" className="hidden font-mono sm:inline-flex">
					Entur · Gemini
				</Badge>
			</div>
		</header>
		{children}
	</div>
);

export const ChatPageSkeleton = () => (
	<Shell>
		<div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 overflow-hidden p-4">
			<div className="ml-auto max-w-[75%] rounded-2xl rounded-br-sm bg-primary/10 px-3.5 py-2">
				<Skeleton fitContent>
					<p className="text-sm">Når går neste tog til Bergen?</p>
				</Skeleton>
			</div>
			<div className="mr-auto max-w-[85%] space-y-2">
				<Skeleton className="h-7 w-56 rounded-md" />
				<Skeleton fitContent>
					<p className="text-sm">
						Lorem ipsum dolor sit amet consectetur adipisicing.
					</p>
				</Skeleton>
			</div>
		</div>
		<div className="border-t">
			<div className="mx-auto flex w-full max-w-3xl gap-2 p-4">
				<Skeleton className="h-10 flex-1 rounded-xl" />
				<Skeleton className="size-10 rounded-xl" />
			</div>
		</div>
	</Shell>
);

const summarise = (output: unknown) => {
	if (!Array.isArray(output)) return null;
	if (output.length === 0) return "ingen treff";

	return `${output.length} treff`;
};

const ToolTrace = ({
	name,
	state,
	input,
	output,
}: {
	name: string;
	state: string;
	input: unknown;
	output: unknown;
}) => {
	const failed = state === "output-error" || state === "output-denied";
	const done = state === "output-available";
	const args =
		input && typeof input === "object"
			? Object.entries(input as Record<string, unknown>)
					.map(([key, value]) => `${key}: ${String(value)}`)
					.join("  ")
			: "";

	return (
		<div className="flex w-fit max-w-full items-center gap-2 rounded-lg border bg-muted/40 px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground">
			{failed ? (
				<TriangleAlert className="size-3.5 shrink-0 text-destructive" />
			) : done ? (
				<Check className="size-3.5 shrink-0 text-foreground" />
			) : (
				<Loader2 className="size-3.5 shrink-0 animate-spin" />
			)}
			<Wrench className="size-3.5 shrink-0 opacity-50" />
			<span className="font-medium text-foreground">{name}</span>
			{args ? <span className="truncate">{args}</span> : null}
			{done && summarise(output) ? (
				<span className="shrink-0 text-foreground/70">
					→ {summarise(output)}
				</span>
			) : null}
		</div>
	);
};

const UnsuspendedChatPage = () => {
	const [input, setInput] = useState("");
	const endRef = useRef<HTMLDivElement>(null);
	const { messages, sendMessage, status, stop, error } =
		useChat<AgentUIMessage>({
			transport: new DefaultChatTransport({ api: "/api/chat" }),
		});

	const busy = status === "submitted" || status === "streaming";

	// biome-ignore lint/correctness/useExhaustiveDependencies: scroll on every change
	useEffect(() => {
		endRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [messages, busy]);

	const send = (text: string) => {
		if (!text.trim() || status !== "ready") return;
		sendMessage({ text });
		setInput("");
	};

	const onSubmit = (event: FormEvent) => {
		event.preventDefault();
		send(input);
	};

	return (
		<Shell>
			<div className="flex-1 overflow-y-auto">
				<div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 py-6">
					{messages.length === 0 ? (
						<div className="flex flex-col items-center gap-5 py-12 text-center">
							<div className="flex size-12 items-center justify-center rounded-2xl bg-muted">
								<TrainFront className="size-6 text-muted-foreground" />
							</div>
							<div className="space-y-1">
								<p className="font-medium">Hvor skal du?</p>
								<p className="text-muted-foreground text-sm">
									Spør på vanlig norsk. Jeg slår opp holdeplasser og planlegger
									reisen.
								</p>
							</div>
							<div className="flex flex-wrap justify-center gap-2">
								{SUGGESTIONS.map((suggestion) => (
									<button
										key={suggestion}
										type="button"
										onClick={() => send(suggestion)}
										className="rounded-full border px-3 py-1.5 text-left text-sm transition-colors hover:bg-muted"
									>
										{suggestion}
									</button>
								))}
							</div>
						</div>
					) : null}

					{messages.map((message) =>
						message.role === "user" ? (
							<div
								key={message.id}
								className="ml-auto max-w-[75%] rounded-2xl rounded-br-sm bg-primary px-3.5 py-2 text-primary-foreground"
							>
								{message.parts.map((part, index) =>
									part.type === "text" ? (
										<p key={index} className="whitespace-pre-wrap text-sm">
											{part.text}
										</p>
									) : null,
								)}
							</div>
						) : (
							<div
								key={message.id}
								className="mr-auto flex max-w-[90%] flex-col gap-2"
							>
								{message.parts.map((part, index) => {
									if (part.type === "text") {
										return (
											<p
												key={index}
												className="whitespace-pre-wrap text-sm leading-relaxed"
											>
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
												output={"output" in part ? part.output : undefined}
											/>
										);
									}

									return null;
								})}
							</div>
						),
					)}

					{busy ? (
						<div className="mr-auto flex items-center gap-2 text-muted-foreground text-sm">
							<Loader2 className="size-3.5 animate-spin" />
							Tenker…
						</div>
					) : null}

					{error ? (
						<div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-destructive text-sm">
							Noe gikk galt: {error.message}
						</div>
					) : null}

					<div ref={endRef} />
				</div>
			</div>

			<div className="border-t bg-background">
				<form
					onSubmit={onSubmit}
					className="mx-auto flex w-full max-w-3xl gap-2 p-4"
				>
					<Input
						value={input}
						onChange={(event) => setInput(event.target.value)}
						placeholder="Spør om en reise…"
						disabled={busy}
						className="h-10 rounded-xl"
					/>
					{busy ? (
						<Button
							type="button"
							size="icon"
							variant="secondary"
							onClick={stop}
							className="size-10 shrink-0 rounded-xl"
						>
							<Square className="size-4" />
						</Button>
					) : (
						<Button
							type="submit"
							size="icon"
							disabled={!input.trim()}
							className="size-10 shrink-0 rounded-xl"
						>
							<ArrowUp className="size-4" />
						</Button>
					)}
				</form>
			</div>
		</Shell>
	);
};

export const ChatPage = () => (
	<Suspense fallback={<ChatPageSkeleton />}>
		<UnsuspendedChatPage />
	</Suspense>
);
