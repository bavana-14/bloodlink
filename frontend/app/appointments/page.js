import AuthGate from "@/src/components/AuthGate";
import AppointmentsPanel from "@/src/components/AppointmentsPanel";
export default function AppointmentsPage() {
  return <AuthGate><main><section className="inner-hero"><div className="eyebrow" style={{ justifyContent: "center" }}>DONATION SCHEDULE</div><h1>Appointments</h1><p>Propose, confirm, or reschedule donation dates with the other participant.</p></section><section className="page-section"><div className="container"><AppointmentsPanel /></div></section></main></AuthGate>;
}
