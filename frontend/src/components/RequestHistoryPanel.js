"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/src/services/api";

const initialFilters = { search: "", requestType: "", status: "", response: "", appointmentStatus: "", sort: "newest" };
export default function RequestHistoryPanel({ audience = "user" }) {
  const donor = audience === "donor";
  const [form, setForm] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [requests, setRequests] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const load = useCallback(async (page = 1) => {
    setError("");
    try {
      const path = donor ? "/requests/donor/request-history" : "/requests/request-history";
      const { data } = await api.get(path, { params: { ...filters, page, limit: 15 } });
      setRequests(data.requests || []);
      setPagination(data.pagination || { page: 1, pages: 1, total: 0 });
    } catch (e) { setError(e.response?.data?.message || "Unable to load request history"); }
  }, [donor, filters]);
  useEffect(() => {
    const path = donor ? "/requests/donor/request-history" : "/requests/request-history";
    api.get(path, { params: { ...filters, page: 1, limit: 15 } })
      .then(({ data }) => { setRequests(data.requests || []); setPagination(data.pagination || { page: 1, pages: 1, total: 0 }); })
      .catch(e => setError(e.response?.data?.message || "Unable to load request history"));
  }, [donor, filters]);
  const cancel = async id => {
    setBusy(id); setError("");
    try { await api.patch(`/requests/${id}/cancel`); await load(pagination.page); }
    catch (e) { setError(e.response?.data?.message || "Unable to cancel request"); }
    finally { setBusy(""); }
  };
  const apply = event => {
    event.preventDefault();
    setPagination(current => ({ ...current, page: 1 }));
    setFilters({ ...form, status: form.status === "Appointment Scheduled" ? "" : form.status, appointmentStatus: form.status === "Appointment Scheduled" ? "Confirmed" : "" });
  };
  return <section className="panel"><div className="panel-heading"><div><h2>{donor ? "Received requests" : "My blood requests"}</h2><small>{pagination.total} record(s)</small></div>{!donor&&<div className="action-row"><Link className="btn btn-outline" href="/general-request">General request</Link><Link className="btn btn-primary" href="/emergency/create">Emergency request</Link></div>}</div>
    <form className="history-filters" onSubmit={apply}><input aria-label="Search requests" placeholder="Search request, city or hospital" value={form.search} onChange={event => setForm({ ...form, search: event.target.value })}/><select aria-label="Request type" value={form.requestType} onChange={event => setForm({ ...form, requestType: event.target.value })}><option value="">All request types</option><option value="GENERAL">General</option><option value="EMERGENCY">Emergency</option></select><select aria-label="Request status" value={form.status} onChange={event => setForm({ ...form, status: event.target.value })}><option value="">All statuses</option><option>Pending</option><option>Donor Contacted</option><option>Accepted</option><option>Fulfilled</option><option>Completed</option><option>Cancelled</option><option>Expired</option><option>Appointment Scheduled</option></select>{donor&&<select aria-label="Your response" value={form.response} onChange={event => setForm({ ...form, response: event.target.value })}><option value="">All responses</option><option value="pending">New / Pending</option><option value="accepted">Accepted</option><option value="declined">Declined</option></select>}<select aria-label="Sort order" value={form.sort} onChange={event => setForm({ ...form, sort: event.target.value })}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select><button className="btn btn-primary" type="submit">Apply filters</button></form>
    {error&&<div className="message error" role="alert">{error}</div>}
    {!requests.length&&!error?<div className="empty-state"><p>{donor?"No matching requests have been sent to your profile yet.":"No blood requests found."}</p></div>:<div className="request-list">{requests.map(request=>{const appointment=request.appointmentSummary;return <article className="request-row" key={request._id}><div><strong>{request.requestId} · {request.bloodGroup}</strong><p>{request.requestType||"EMERGENCY"} · {request.units} unit(s) · {request.hospitalName} · {request.city}</p><small>Created {new Date(request.createdAt).toLocaleDateString()} · Required {new Date(request.requiredDate).toLocaleDateString()} · Status: {request.status}</small>{donor&&<p>Your response: <strong>{request.donorResponse}</strong></p>}{!donor&&<p>{request.matchingDonorCount||0} potential match(es) · {request.acceptedDonorCount||0} accepted · {request.declinedResponseCount||0} declined</p>}{appointment&&<p>Appointment: {appointment.status} · {new Date(appointment.confirmedDate||appointment.proposedDate).toLocaleString()}</p>}</div><div className="action-row"><Link className="btn btn-outline" href={`/requests/${request._id}`}>Details</Link>{!donor&&!["Cancelled","Fulfilled","Completed","Expired"].includes(request.status)&&<button className="btn btn-outline" disabled={busy===request._id} onClick={()=>cancel(request._id)}>Cancel</button>}</div></article>})}</div>}
    {pagination.pages>1&&<div className="pagination"><button className="btn btn-outline" disabled={pagination.page<=1} onClick={()=>load(pagination.page-1)}>Previous</button><span>Page {pagination.page} of {pagination.pages}</span><button className="btn btn-outline" disabled={pagination.page>=pagination.pages} onClick={()=>load(pagination.page+1)}>Next</button></div>}
  </section>;
}
