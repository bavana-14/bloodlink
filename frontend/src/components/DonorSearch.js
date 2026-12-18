"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import Link from "next/link";
import { searchDonors } from "@/src/services/donorService";

const emptyFilters = { bloodGroup: "", district: "", city: "", state: "", availability: "", verificationStatus: "" };
export default function DonorSearch() {
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(emptyFilters);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [error, setError] = useState("");
  const load = async (page = 1, criteria = filters) => {
    setLoading(true); setError("");
    try {
      const { data } = await searchDonors({ ...criteria, limit: 12, page });
      setDonors(data.donors || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (e) {
      setDonors([]);
      setError(e.response?.data?.message || "Unable to load donors");
    } finally { setLoading(false); }
  };
  useEffect(() => {
    const params = new URLSearchParams(queryString);
    const initial = { ...emptyFilters };
    for (const key of Object.keys(initial)) initial[key] = params.get(key) || "";
    searchDonors({ ...initial, limit: 12, page: 1 })
      .then(({ data }) => { setFilters(initial); setDonors(data.donors || []); setPagination(data.pagination || { page: 1, pages: 1, total: 0 }); })
      .catch(e => setError(e.response?.data?.message || "Unable to load donors"))
      .finally(() => setLoading(false));
  }, [queryString]);
  return <main><section className="inner-hero"><div className="eyebrow" style={{ justifyContent: "center" }}>DONOR NETWORK</div><h1>Find a blood donor</h1><p>Search verified, available donors near you.</p><Link className="btn btn-outline" href="/search-history">View search history</Link></section><section className="page-section"><div className="container">
    <form className="donor-toolbar" onSubmit={event => { event.preventDefault(); load(1); }}><select value={filters.bloodGroup} onChange={event => setFilters({ ...filters, bloodGroup: event.target.value })}><option value="">All blood groups</option>{["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(group => <option key={group}>{group}</option>)}</select><input placeholder="City" value={filters.city} onChange={event => setFilters({ ...filters, city: event.target.value })}/><input placeholder="District" value={filters.district} onChange={event => setFilters({ ...filters, district: event.target.value })}/><input placeholder="State" value={filters.state} onChange={event => setFilters({ ...filters, state: event.target.value })}/><select value={filters.availability} onChange={event => setFilters({ ...filters, availability: event.target.value })}><option value="">Available donors</option><option value="available">Available</option></select><button type="submit" className="btn btn-primary"><Search size={16}/>Search</button><button type="button" className="btn btn-outline" onClick={() => { setFilters(emptyFilters); load(1, emptyFilters); }}>Clear filters</button></form>
    {error && <div className="message error">{error}</div>}
    {loading ? <p>Loading donors...</p> : !donors.length ? <div className="form-shell" style={{ textAlign: "center" }}><h3>No donors found</h3><p>Try changing your filters or location.</p></div> : <><p style={{ color: "var(--muted)", fontSize: 13 }}>{pagination.total} donor{pagination.total === 1 ? "" : "s"} found</p><div className="donor-grid">{donors.map(d => <article className="donor-card" key={d._id}><Link href={`/donors/${d._id}`} aria-label={`View ${d.fullName || d.name}'s profile`}><img className="donor-avatar" src={d.profileImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(d.fullName || d.name || "Donor")}`} alt={`${d.fullName || d.name} profile`}/><div className="donor-top"><div><h3>{d.fullName || d.name}</h3><p>{d.city}{d.district ? `, ${d.district}` : ""}</p>{d.isDemo && <small style={{ color: "var(--primary)" }}>DEMO DATA</small>}</div><div className="donor-blood">{d.bloodGroup}</div></div><p>Age: {d.age || "Not listed"} · {d.lastDonationDate ? `Last donated ${new Date(d.lastDonationDate).toLocaleDateString()}` : "Donation date not listed"}</p><div className="status-row"><span className={d.available ? "available" : "unavailable"}>{d.available ? "● Available" : "● Unavailable"}</span><span>{d.verificationStatus === "verified" ? "✓ Verified" : "Pending verification"}</span></div></Link><Link className="btn btn-outline" href="/general-request">Create a blood request</Link></article>)}</div><div className="pagination"><button className="btn btn-outline" disabled={pagination.page <= 1} onClick={() => load(pagination.page - 1)}>Previous</button><span>Page {pagination.page} of {pagination.pages}</span><button className="btn btn-outline" disabled={pagination.page >= pagination.pages} onClick={() => load(pagination.page + 1)}>Next</button></div></>}
  </div></section></main>;
}
