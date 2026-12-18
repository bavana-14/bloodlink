import AuthGate from "@/src/components/AuthGate";
import AdminDataPage from "@/src/components/AdminDataPage";
export default function AdminRequests(){return <AuthGate roles={["admin"]}><AdminDataPage type="requests"/></AuthGate>}
