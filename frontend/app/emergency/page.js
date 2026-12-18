"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/src/services/api";

export default function EmergencyPage() {
  const [requests, setRequests] = useState([]);
  const [matches, setMatches] = useState({});
  const [role, setRole] = useState("");
  const [sessionChecked, setSessionChecked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const { data } = await api.get("/requests/emergency", { params: { limit: 50 } });
      setRequests(data.requests || []);
      if (["donor", "both"].includes(role)) {
        const { data: matchData } = await api.get("/requests/matches", { params: { requestType: "EMERGENCY", limit: 50 } });
        setMatches(Object.fromEntries((matchData.requests || []).map(request => [request._id, request])));
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load emergency requests.");
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    let active = true;
    api.get("/auth/me")
      .then(({ data }) => {
        if (active) setRole(data.user.role);
      })
      .catch(() => {
        if (active) setRole("");
      })
      .finally(() => { if (active) setSessionChecked(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    api.get("/requests/emergency", { params: { limit: 50 } })
      .then(({ data }) => { if (active) setRequests(data.requests || []); })
      .catch(requestError => { if (active) setError(requestError.response?.data?.message || "Unable to load emergency requests."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!["donor", "both"].includes(role)) return undefined;
    let active = true;
    api.get("/requests/matches", { params: { requestType: "EMERGENCY", limit: 50 } })
      .then(({ data }) => {
        if (active) setMatches(Object.fromEntries((data.requests || []).map(request => [request._id, request])));
      })
      .catch(requestError => {
        if (active) setError(requestError.response?.data?.message || "Unable to load your emergency matches.");
      });
    return () => { active = false; };
  }, [role]);

  const respond = async (requestId, response) => {
    setError("");
    try {
      await api.patch(`/requests/${requestId}/respond`, { response });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to respond to this request.");
    }
  };

  return <main>
    <section className="inner-hero" style={{ background: "linear-gradient(135deg,#fff1f2,#fff7ed)" }}>
      <div className="eyebrow" style={{ justifyContent: "center" }}>URGENT BLOOD SUPPORT</div>
      <h1>Emergency requests</h1>
      <p>View active emergency blood requests. Requester contact details are shared only through authorized request workflows.</p>
      <div className="action-row" style={{ justifyContent: "center" }}>
        <Link className="btn btn-primary" href="/emergency/create">Create emergency request</Link>
        {sessionChecked && !role && <Link className="btn btn-outline" href="/login">Log in to respond as a donor</Link>}
      </div>
    </section>
    <section className="page-section"><div className="container">
      {error && <div className="message error" role="alert">{error}</div>}
      {loading ? <p>Loading emergency requests…</p> : requests.length === 0
        ? <div className="empty-state"><h2>No active emergency requests</h2><p>There are no current requests due today or later.</p><Link className="btn btn-outline" href="/find-donors">Find donors</Link></div>
        : <div className="request-list">{requests.map(request => {
          const match = matches[request._id];
          return <article className="request-row" key={request._id}>
            <div>
              <strong>{request.bloodGroup} · {request.units} unit(s) · {request.priority}</strong>
              <p>{request.hospitalName} · {[request.city, request.district, request.state].filter(Boolean).join(", ")}</p>
              <small>Required {new Date(request.requiredDate).toLocaleDateString()} · Status: {request.status} · {request.requestId}</small>
            </div>
            {match?.donorResponse === "pending" && <div className="action-row">
              <button className="btn btn-primary" onClick={() => respond(request._id, "accepted")}>Accept</button>
              <button className="btn btn-outline" onClick={() => respond(request._id, "declined")}>Decline</button>
            </div>}
            {match && match.donorResponse !== "pending" && <span>Your response: {match.donorResponse}</span>}
          </article>;
        })}</div>}
    </div></section>
  </main>;
}
