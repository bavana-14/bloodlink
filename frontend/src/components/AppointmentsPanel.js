"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/src/services/api";

export default function AppointmentsPanel() {
  const [appointments, setAppointments] = useState([]);
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [dates, setDates] = useState({});
  const [times, setTimes] = useState({});
  const load = useCallback(async () => {
    try {
      const [{ data: appointmentData }, { data: userData }] = await Promise.all([api.get("/appointments"), api.get("/auth/me")]);
      setAppointments(appointmentData.appointments || []);
      setUser(userData.user);
    } catch (e) { setError(e.response?.data?.message || "Unable to load appointments"); }
  }, []);
  useEffect(() => {
    Promise.all([api.get("/appointments"), api.get("/auth/me")])
      .then(([{ data: appointmentData }, { data: userData }]) => {
        setAppointments(appointmentData.appointments || []);
        setUser(userData.user);
      })
      .catch(e => setError(e.response?.data?.message || "Unable to load appointments"));
  }, []);
  const act = async (id, method, path, body) => {
    setBusy(id); setError("");
    try { await api[method](path, body); await load(); }
    catch (e) { setError(e.response?.data?.message || "Unable to update appointment"); }
    finally { setBusy(""); }
  };
  return <section className="panel"><div className="panel-heading"><h2>Donation appointments</h2><button className="btn btn-outline" onClick={load}>Refresh</button></div>
    {error && <div className="message error" role="alert">{error}</div>}
    {!appointments.length && !error ? <div className="empty-state"><p>No appointments yet. Select an accepted donor and propose a date from the request details.</p><Link className="btn btn-primary" href="/my-requests">View requests</Link></div> :
      <div className="request-list">{appointments.map(item => {
        const request = item.requestId || {};
        const ownProposal = String(item.proposedBy) === String(user?.id);
        const date = dates[item._id] || "";
        const time = times[item._id] || "";
        const terminal = ["Cancelled", "Completed", "Missed"].includes(item.status);
        return <article className="request-row appointment-row" key={item._id}><div className="appointment-info"><strong>{request.requestId || "Donation appointment"} · {request.bloodGroup || ""}</strong><p>{item.hospitalName} · {request.city || item.donorId?.city || ""}</p><p>Status: <b>{item.status}</b> · Proposed {new Date(item.proposedDate).toLocaleString()}{item.proposedTime ? `, ${item.proposedTime}` : ""}</p>{item.confirmedDate && <p>Confirmed for {new Date(item.confirmedDate).toLocaleString()}</p>}<Link href={`/requests/${request._id || item.requestId?._id}`}>Open request</Link>
          {!!item.rescheduleHistory?.length && <details><summary>Date history ({item.rescheduleHistory.length})</summary>{item.rescheduleHistory.map((entry, index) => <p key={`${entry._id || index}`}>{new Date(entry.date).toLocaleString()} {entry.time} · {entry.status}</p>)}</details>}
        </div><div className="appointment-actions">{!terminal && <><div className="appointment-date-fields"><input aria-label="Proposed date" type="date" onFocus={event => { event.currentTarget.min = new Date().toISOString().slice(0, 10); }} value={date} onChange={event => setDates(current => ({ ...current, [item._id]: event.target.value }))}/><input aria-label="Proposed time" type="time" value={time} onChange={event => setTimes(current => ({ ...current, [item._id]: event.target.value }))}/></div><button className="btn btn-outline" disabled={busy === item._id || !date} onClick={() => act(item._id, "patch", `/appointments/${item._id}/propose-date`, { proposedDate: date, proposedTime: time })}>Suggest date</button>{item.status !== "Confirmed" && !ownProposal && <button className="btn btn-primary" disabled={busy === item._id} onClick={() => act(item._id, "patch", `/appointments/${item._id}/confirm`)}>Confirm date</button>}<button className="btn btn-outline" disabled={busy === item._id} onClick={() => act(item._id, "patch", `/appointments/${item._id}/cancel`)}>Cancel</button></>}</div></article>;
      })}</div>}
  </section>;
}
