import { Suspense } from "react";
import RequestDetails from "@/src/components/RequestDetails";
export default function RequestDetailsPage({params}) {
  return <Suspense fallback={<main className="page-section">Loading request…</main>}><RequestDetailsRoute params={params}/></Suspense>;
}
async function RequestDetailsRoute({params}) {
  const {id}=await params;
  return <RequestDetails requestId={id}/>;
}
