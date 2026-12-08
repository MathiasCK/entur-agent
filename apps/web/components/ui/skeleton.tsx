import { cn } from "~/lib/utils";

export interface SkeletonProps extends React.ComponentProps<"div"> {
	height?: string | number;
	width?: string | number;
	absolute?: boolean;
	fitContent?: boolean;
	as?: "div" | "span";
}

export const Skeleton = ({
	height,
	absolute,
	style,
	width,
	fitContent,
	children,
	className,
	as,
	...restProps
}: SkeletonProps) => {
	const Component = as ?? "div";
	return (
		<Component
			aria-busy="true"
			className={cn(
				"w-full h-12.5 rounded-md bg-primary/10 border-0 *:invisible",
				"animate-pulse",
				className,
			)}
			{...restProps}
			style={{
				...style,
				height,
				width: width,
				position: absolute ? "absolute" : "relative",
				...(fitContent && {
					width: "fit-content",
					height: "fit-content",
				}),
			}}
		>
			<span aria-hidden="true">{children}</span>
		</Component>
	);
};
