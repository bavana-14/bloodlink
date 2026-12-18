import { Suspense } from "react";
import DonorDetails from "@/src/components/DonorDetails";
export default function DonorDetailsPage({params}) {
  return <Suspense fallback={<main className="page-section">Loading donor profile…</main>}><DonorDetailsRoute params={params}/></Suspense>;
}
async function DonorDetailsRoute({params}) {
  const {id}=await params;
  return <DonorDetails donorId={id}/>;
}
