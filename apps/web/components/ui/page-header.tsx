import { Skeleton } from "~/components/ui/skeleton";

export interface PageHeaderProps {
	title?: string;
	description?: string;
}

export const PageHeaderSkeleton = ({ title, description }: PageHeaderProps) => {
	return (
		<header className="space-y-1">
			<Skeleton fitContent>
				<h1 className="text-2xl font-semibold tracking-tight">
					{title ?? "Lorem ipsum dolor sit."}
				</h1>
			</Skeleton>
			<Skeleton fitContent>
				<p className="text-sm text-muted-foreground">
					{description ??
						"Lorem ipsum dolor sit amet, consectetur adipisicing elit. Quaerat, dignissimos?"}
				</p>
			</Skeleton>
		</header>
	);
};

export const PageHeader = ({ title, description }: PageHeaderProps) => {
	return (
		<header className="space-y-1">
			<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
			<p className="text-sm text-muted-foreground">{description}</p>
		</header>
	);
};
