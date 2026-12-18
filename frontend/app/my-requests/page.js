import AuthGate from "@/src/components/AuthGate";
import RequestHistoryPanel from "@/src/components/RequestHistoryPanel";
export default function MyRequestsPage(){return <AuthGate roles={["user"]}><main><section className="inner-hero"><div className="eyebrow" style={{justifyContent:"center"}}>REQUEST TRACKING</div><h1>My blood requests</h1></section><section className="page-section"><div className="container"><RequestHistoryPanel/></div></section></main></AuthGate>}
