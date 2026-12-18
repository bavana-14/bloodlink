import AuthGate from "@/src/components/AuthGate";
import RequestHistoryPanel from "@/src/components/RequestHistoryPanel";
export default function DonorRequestHistoryPage(){return <AuthGate roles={["donor"]}><main><section className="inner-hero"><div className="eyebrow" style={{justifyContent:"center"}}>DONOR REQUEST HISTORY</div><h1>Requests sent to you</h1></section><section className="page-section"><div className="container"><RequestHistoryPanel audience="donor"/></div></section></main></AuthGate>}
