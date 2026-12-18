import AuthGate from "@/src/components/AuthGate";
import AdminDataPage from "@/src/components/AdminDataPage";
export default function AdminDonations(){return <AuthGate roles={["admin"]}><AdminDataPage type="donations"/></AuthGate>}
