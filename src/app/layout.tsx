import type { Metadata } from "next";
// THIS LINE BELOW IS CRITICAL - It loads the styles
import "./globals.css"; 

export const metadata: Metadata = {
  title: "Latency Visualizer",
  description: "3D Network Map",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
