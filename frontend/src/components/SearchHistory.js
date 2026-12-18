"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/src/services/api";

export default function SearchHistory() {
  const router = useRouter();
  const [history, setHistory] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (page = 1) => {
    setError("");
    try {
      const { data } = await api.get("/search-history", { params: { page, limit: 20 } });
      setHistory(data.history || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (e) {
      setError(e.response?.data?.message || "Unable to load search history");
    }
  }, []);
  useEffect(() => {
    api.get("/search-history", { params: { page: 1, limit: 20 } })
      .then(({ data }) => { setHistory(data.history || []); setPagination(data.pagination || { page: 1, pages: 1, total: 0 }); })
      .catch(e => setError(e.response?.data?.message || "Unable to load search history"));
  }, []);
  const repeat = entry => {
    const params = new URLSearchParams();
    for (const key of ["bloodGroup", "city", "district", "state"]) if (entry[key]) params.set(key, entry[key]);
    for (const key of ["availability", "verificationStatus"]) if (entry.filters?.[key]) params.set(key, entry.filters[key]);
    router.push(`/find-donors${params.size ? `?${params.toString()}` : ""}`);
  };
  const remove = async id => {
    setBusy(true);
    try {
      await api.delete(`/search-history/${id}`);
      await load(history.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page);
    } catch (e) { setError(e.response?.data?.message || "Unable to delete search"); }
    finally { setBusy(false); }
  };
  const clear = async () => {
    if (!window.confirm("Clear all your saved donor searches?")) return;
    setBusy(true);
    try { await api.delete("/search-history"); await load(1); }
    catch (e) { setError(e.response?.data?.message || "Unable to clear search history"); }
    finally { setBusy(false); }
  };
  return <section className="panel"><div className="panel-heading"><div><h2>Search history</h2><small>{pagination.total} saved searches</small></div><button className="btn btn-outline" onClick={clear} disabled={busy || pagination.total === 0}>Clear all</button></div>
    {error && <div className="message error" role="alert">{error}</div>}
    {!history.length && !error ? <div className="empty-state"><p>No saved searches yet. Searches you make while signed in will appear here.</p><Link className="btn btn-primary" href="/find-donors">Find donors</Link></div> :
      <div className="request-list">{history.map(entry => <article className="request-row" key={entry._id}><div><strong>{entry.bloodGroup || "Any blood group"} · {entry.city || entry.district || entry.state || "Any location"}</strong><p>{[entry.city, entry.district, entry.state].filter(Boolean).join(", ") || "No location filter"}{entry.filters?.availability ? ` · ${entry.filters.availability}` : ""}</p><small>{entry.resultCount} result(s) · {new Date(entry.searchedAt).toLocaleString()}</small></div><div className="action-row"><button className="btn btn-primary" onClick={() => repeat(entry)}>Search again</button><button className="btn btn-outline" disabled={busy} onClick={() => remove(entry._id)}>Delete</button></div></article>)}</div>}
    {pagination.pages > 1 && <div className="pagination"><button className="btn btn-outline" disabled={pagination.page <= 1} onClick={() => load(pagination.page - 1)}>Previous</button><span>Page {pagination.page} of {pagination.pages}</span><button className="btn btn-outline" disabled={pagination.page >= pagination.pages} onClick={() => load(pagination.page + 1)}>Next</button></div>}
  </section>;
}
