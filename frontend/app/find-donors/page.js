
import { Suspense } from "react";
import DonorSearch from "@/src/components/DonorSearch";

export default function FindDonorsPage() {
  return (
    <Suspense fallback={<main className="page-section">Loading donors…</main>}>
      <DonorSearch />
    </Suspense>
  );
}

