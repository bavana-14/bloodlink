import AuthGate from "@/src/components/AuthGate";
import SearchHistory from "@/src/components/SearchHistory";
export default function SearchHistoryPage() {
  return <AuthGate roles={["user"]}><main><section className="inner-hero"><div className="eyebrow" style={{ justifyContent: "center" }}>YOUR SEARCHES</div><h1>Search history</h1><p>Review and repeat your previous donor searches.</p></section><section className="page-section"><div className="container"><SearchHistory /></div></section></main></AuthGate>;
}
