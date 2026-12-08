import type { Metadata } from "next";
import "~/app/globals.css";

export const metadata: Metadata = {
	title: "Entur-agent",
	description: "Agentisk reiseassistent for norsk kollektivtrafikk.",
};

const RootLayout = ({ children }: LayoutProps<"/">) => (
	<html lang="nb">
		<body>{children}</body>
	</html>
);

export default RootLayout;
