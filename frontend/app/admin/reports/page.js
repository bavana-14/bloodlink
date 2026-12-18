import AuthGate from "@/src/components/AuthGate";
import AdminDataPage from "@/src/components/AdminDataPage";
export default function AdminReports(){return <AuthGate roles={["admin"]}><AdminDataPage type="reports"/></AuthGate>}
