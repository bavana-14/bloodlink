import AuthGate from "@/src/components/AuthGate";
import AdminDataPage from "@/src/components/AdminDataPage";
export default function AdminUsers(){return <AuthGate roles={["admin"]}><AdminDataPage type="users"/></AuthGate>}
