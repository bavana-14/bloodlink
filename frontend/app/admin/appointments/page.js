import AuthGate from "@/src/components/AuthGate";
import AdminDataPage from "@/src/components/AdminDataPage";
export default function AdminAppointments(){return <AuthGate roles={["admin"]}><AdminDataPage type="appointments"/></AuthGate>}
