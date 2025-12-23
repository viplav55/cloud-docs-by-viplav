import "./globals.css";
import { Inter } from "next/font/google"; // Using Google Fonts
import ReduxProvider from "./components/providers/ReduxProvider";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "Drive UI",
  description: "A premium file manager interface",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-background text-foreground`}>
        <ReduxProvider>{children}</ReduxProvider>
      </body>
    </html>
  );
}
