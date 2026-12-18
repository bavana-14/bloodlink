import AuthGate from "@/src/components/AuthGate";
import AdminDataPage from "@/src/components/AdminDataPage";
export default function AdminDonors(){return <AuthGate roles={["admin"]}><AdminDataPage type="donors"/></AuthGate>}
