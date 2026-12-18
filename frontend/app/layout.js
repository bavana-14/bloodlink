import { Suspense } from "react";
import "./globals.css";
import "./interaction.css";
import Navbar from "@/src/components/Navbar";

export const metadata = {
  title: "BloodLink | Every Drop Connects a Life",
  description: "Connect blood donors with patients who urgently need blood.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <Suspense fallback={null}>
          <Navbar />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
