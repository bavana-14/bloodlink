import AuthGate from "@/src/components/AuthGate";
import NotificationsPanel from "@/src/components/NotificationsPanel";
export default function NotificationsPage(){return <AuthGate><main><section className="inner-hero"><div className="eyebrow" style={{justifyContent:"center"}}>UPDATES</div><h1>Notifications</h1></section><section className="page-section"><div className="container"><NotificationsPanel/></div></section></main></AuthGate>}
