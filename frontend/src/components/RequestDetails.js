"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AuthGate from "@/src/components/AuthGate";
import { api } from "@/src/services/api";
import { isDonorRole, isRequesterRole } from "@/src/utils/auth";

const isSelected = (request, donorId) => (request.selectedDonors || []).some(id => String(id) === String(donorId));
export default function RequestDetails({ requestId }) {
  const [request, setRequest] = useState(null);
  const [appointment, setAppointment] = useState(null);
  const [donation, setDonation] = useState(null);
  const [user, setUser] = useState(null);
  const [donor, setDonor] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [proposedDate, setProposedDate] = useState("");
  const [proposedTime, setProposedTime] = useState("");
  const load = useCallback(async () => {
    try {
      const [{ data: requestData }, { data: userData }] = await Promise.all([api.get(`/requests/${requestId}`), api.get("/auth/me")]);
      setRequest(requestData.request);
      setAppointment(requestData.appointment || null);
      setDonation(requestData.donation || null);
      setUser(userData.user);
      if (isDonorRole(userData.user.role)) {
        const { data } = await api.get("/donors/mine");
        setDonor(data.donor);
      }
    } catch (e) { setError(e.response?.data?.message || "Unable to load request"); }
  }, [requestId]);
  useEffect(() => {
    let active = true;
    Promise.all([api.get(`/requests/${requestId}`), api.get("/auth/me")])
      .then(async ([{ data: requestData }, { data: userData }]) => {
        if (!active) return;
        setRequest(requestData.request);
        setAppointment(requestData.appointment || null);
        setDonation(requestData.donation || null);
        setUser(userData.user);
        if (isDonorRole(userData.user.role)) {
          const { data } = await api.get("/donors/mine");
          if (active) setDonor(data.donor);
        }
      })
      .catch(e => { if (active) setError(e.response?.data?.message || "Unable to load request"); });
    return () => { active = false; };
  }, [requestId]);
  const act = async action => {
    setBusy(true); setError("");
    try { await action(); await load(); }
    catch (e) { setError(e.response?.data?.message || "Unable to update request"); }
    finally { setBusy(false); }
  };
  const selectDonor = donorId => act(() => api.patch(`/requests/${requestId}/select-donor`, { donorId }));
  const requesterOwnsRequest = Boolean(user && request && (request.requester === user.id || request.requester?._id === user.id));
  const requesterAccount = Boolean(user && (isRequesterRole(user.role) || user.role === "admin") && requesterOwnsRequest);
  const donorAccount = Boolean(user && isDonorRole(user.role) && !requesterOwnsRequest);
  const schedule = () => {
    const donorId = donorAccount ? donor?._id : request?.responses?.find(item => item.selected)?.donor?._id;
    if (!donorId || !proposedDate) return setError("Select an accepted donor and a proposed date.");
    return act(async () => {
      const { data } = await api.post("/appointments", { requestId, donorId, proposedDate, proposedTime });
      setAppointment(data.appointment);
    });
  };
  const canSchedule = requesterAccount
    ? request?.responses?.some(item => item.selected && item.status === "accepted")
    : donorAccount && request?.donorResponse === "accepted" && isSelected(request, donor?._id);
  const isTerminal = ["Fulfilled", "Completed", "Cancelled", "Expired"].includes(request?.status);
  return <AuthGate><main><section className="inner-hero"><div className="eyebrow" style={{ justifyContent: "center" }}>REQUEST STATUS</div><h1>{request?.requestId || "Request details"}</h1></section><section className="page-section"><div className="form-shell auth-shell">
    {error && <div className="message error" role="alert">{error}</div>}
    {!request ? <p>Loading request…</p> : <>
      <h2>{request.patientName || "Blood request"} <span className="donor-blood">{request.bloodGroup}</span></h2>
      <p>{request.requestType || "EMERGENCY"} · {request.units} unit(s) · {request.priority}</p>
      <p>{request.hospitalName}, {request.city}{request.district ? `, ${request.district}` : ""}{request.state ? `, ${request.state}` : ""}</p>
      {request.hospitalAddress && <p>{request.hospitalAddress}</p>}
      <p>Required: {new Date(request.requiredDate).toLocaleDateString()}{request.preferredTime ? ` · ${request.preferredTime}` : ""}</p>
      <div className="message success">Status: {request.status}</div>
      <p>Potential matches do not establish clinical compatibility. Hospital staff must confirm donor suitability and compatibility.</p>
      {request.isDemo && <div className="message success">DEMO DATA — fictional request.</div>}
      {requesterAccount && request.responses?.length > 0 && <section><h3>Donor responses</h3>{request.responses.map(item => <article className="request-row" key={item.donor?._id || item.respondedAt}><div><strong>{item.donor?.fullName || "Potential donor"} · {item.donor?.bloodGroup || ""}</strong><p>{item.donor?.city || ""} · {item.status}</p><small>{item.respondedAt ? new Date(item.respondedAt).toLocaleString() : ""}</small>{item.donor?.phone && <p>Consented phone: {item.donor.phone}</p>}</div>{item.status === "accepted" && !item.selected && <button className="btn btn-primary" disabled={busy || (request.selectedDonors || []).length >= request.units} onClick={() => selectDonor(item.donor._id)}>Select donor</button>}{item.selected && <span className="available">Selected for coordination</span>}</article>)}</section>}
      {donorAccount && <p>Your response: <strong>{request.donorResponse || "Pending"}</strong>{isSelected(request, donor?._id) ? " · Selected by requester" : ""}</p>}
      {donorAccount && request.canSeeRequesterContact && request.contactNumber && <div className="message success">Requester contact: <a href={`tel:${request.contactNumber}`}>{request.contactNumber}</a></div>}
      {requesterAccount && !request.consentToShareContact && <p>The requester has not consented to share their contact number with selected donors.</p>}
      {canSchedule && !isTerminal && <section className="panel" style={{ marginTop: 20 }}><h3>{appointment ? "Donation appointment" : "Propose a donation date"}</h3>{appointment && <><p>Status: <strong>{appointment.status}</strong></p><p>Proposed: {new Date(appointment.proposedDate).toLocaleString()}{appointment.proposedTime ? ` · ${appointment.proposedTime}` : ""}</p>{appointment.confirmedDate && <p>Confirmed: {new Date(appointment.confirmedDate).toLocaleString()}</p>}</>}
        <div className="form-grid"><div className="field"><label htmlFor="appointment-date">Donation date</label><input id="appointment-date" type="date" onFocus={event => { event.currentTarget.min = new Date().toISOString().slice(0, 10); }} value={proposedDate} onChange={event => setProposedDate(event.target.value)} /></div><div className="field"><label htmlFor="appointment-time">Donation time</label><input id="appointment-time" type="time" value={proposedTime} onChange={event => setProposedTime(event.target.value)} /></div></div>
        <div className="action-row" style={{ marginTop: 14 }}><button className="btn btn-primary" disabled={busy || !proposedDate} onClick={schedule}>{appointment ? "Suggest another date" : "Propose date"}</button>{appointment && appointment.status !== "Confirmed" && String(appointment.proposedBy) !== String(user?.id) && <button className="btn btn-outline" disabled={busy} onClick={() => act(() => api.patch(`/appointments/${appointment._id}/confirm`))}>Confirm date</button>}{appointment && !["Cancelled", "Completed", "Missed"].includes(appointment.status) && <button className="btn btn-outline" disabled={busy} onClick={() => act(() => api.patch(`/appointments/${appointment._id}/cancel`))}>Cancel appointment</button>}</div>
        <p><Link href="/appointments">View all appointments</Link></p>
      </section>}
      {appointment?.status === "Confirmed" && <section className="panel" style={{ marginTop: 20 }}><h3>Donation completion</h3>{donation ? <><p>Reported {new Date(donation.donationDate).toLocaleString()} · Status: {donation.donationStatus} · Verification: {donation.verificationStatus}</p><p>Donor confirmation: {donation.donorConfirmed ? "Received" : "Pending"} · Requester confirmation: {donation.requesterConfirmed ? "Received" : "Pending"}</p>{requesterAccount && donation.donorConfirmed && !donation.requesterConfirmed && <button className="btn btn-primary" disabled={busy} onClick={() => act(async () => { const { data } = await api.patch(`/donations/${donation._id}/confirm-completion`); setDonation(data.donation); })}>Confirm donation interaction</button>}</> : donorAccount && request.canReportDonation ? <div className="action-row"><label>Actual donation date <input type="date" onFocus={event => { event.currentTarget.max = new Date().toISOString().slice(0, 10); }} value={proposedDate} onChange={event => setProposedDate(event.target.value)} /></label><button className="btn btn-primary" disabled={busy || !proposedDate} onClick={() => act(async () => { const { data } = await api.post("/donations", { requestId, donationDate: proposedDate, unitsDonated: 1 }); setDonation(data.donation); })}>Report completed donation</button></div> : <p>After the confirmed appointment, the donor can report completion for confirmation.</p>}</section>}
      {donorAccount && request.status !== "Fulfilled" && !isTerminal && request.donorResponse !== "accepted" && <div className="action-row"><button className="btn btn-primary" disabled={busy} onClick={() => act(() => api.post(`/requests/${requestId}/respond`, { response: "accepted" }))}>Accept request</button><button className="btn btn-outline" disabled={busy} onClick={() => act(() => api.post(`/requests/${requestId}/respond`, { response: "declined" }))}>Decline</button></div>}
      {requesterOwnsRequest && !isTerminal && <button className="btn btn-outline" disabled={busy} onClick={() => act(() => api.patch(`/requests/${requestId}/cancel`))}>Cancel request</button>}
      <p><Link href={donorAccount ? "/donor/request-history" : "/request-history"}>Back to request history</Link></p>
    </>}
  </div></section></main></AuthGate>;
}
