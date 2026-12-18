"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthGate from "@/src/components/AuthGate";
import MyRequests from "@/src/components/MyRequests";
import { api } from "@/src/services/api";

export default function RequesterDashboard() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [donorStats, setDonorStats] = useState(null);
  const [donor, setDonor] = useState(null);
  const [matches, setMatches] = useState([]);
  const [error, setError] = useState("");

  const load = async () => {
    setError("");
    try {
      const [{ data: dashboard }, { data: account }] = await Promise.all([api.get("/dashboard"), api.get("/auth/me")]);
      setUser(account.user);
      setStats(dashboard.stats);
      if (account.user.role === "both") {
        setDonorStats(dashboard.donorStats);
        try {
          const [{ data: donorData }, { data: matchData }] = await Promise.all([api.get("/donors/mine"), api.get("/requests/matches")]);
          setDonor(donorData.donor);
          setMatches(matchData.requests || []);
        } catch (donorError) {
          if (donorError.response?.status !== 404) throw donorError;
        }
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load dashboard.");
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.get("/dashboard"), api.get("/auth/me")])
      .then(async ([{ data: dashboard }, { data: account }]) => {
        if (!active) return;
        setUser(account.user);
        setStats(dashboard.stats);
        if (account.user.role === "both") {
          setDonorStats(dashboard.donorStats);
          try {
            const [{ data: donorData }, { data: matchData }] = await Promise.all([api.get("/donors/mine"), api.get("/requests/matches")]);
            if (active) {
              setDonor(donorData.donor);
              setMatches(matchData.requests || []);
            }
          } catch (donorError) {
            if (donorError.response?.status !== 404 && active) {
              setError(donorError.response?.data?.message || "Unable to load donor dashboard information.");
            }
          }
        }
      })
      .catch(requestError => {
        if (active) setError(requestError.response?.data?.message || "Unable to load dashboard.");
      });
    return () => { active = false; };
  }, []);

  const respond = async (id, response) => {
    try {
      await api.patch(`/requests/${id}/respond`, { response });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to respond to request.");
    }
  };

  return <AuthGate roles={["requester", "both"]}><main>
    <section className="inner-hero"><div className="eyebrow" style={{ justifyContent: "center" }}>REQUESTER DASHBOARD</div><h1>Welcome{user?.name ? `, ${user.name}` : ""}</h1><p>Your requests and account at a glance.</p></section>
    <section className="page-section"><div className="container">
      {error && <div className="message error" role="alert">{error}</div>}
      <div className="panel-grid">{[["Registered donors", "registeredDonors"], ["Donor searches", "totalSearches"], ["Total requests", "totalRequests"], ["Pending requests", "pendingRequests"], ["Accepted responses", "acceptedResponses"], ["Matched donors", "matchedDonors"], ["Upcoming appointments", "upcomingAppointments"], ["Unread notifications", "unreadNotifications"]].map(([label, key]) => <div className="mini-stat" key={key}><strong>{stats?.[key] ?? "—"}</strong><span>{label}</span></div>)}</div>
      <div className="action-row page-shortcuts"><Link className="btn btn-outline" href="/find-donors">Find donors</Link><Link className="btn btn-outline" href="/general-request">General request</Link><Link className="btn btn-primary" href="/emergency/create">Create emergency request</Link></div>
      <div style={{ marginTop: 20 }}><MyRequests /></div>
      {user?.role === "both" && <section className="panel" style={{ marginTop: 20 }}>
        <div className="panel-heading"><div><h2>Donor account</h2><p>{donor ? `${donor.bloodGroup} · ${donor.city} · ${donor.verificationStatus}` : "Complete your donor profile to receive matching requests."}</p></div>
          {!donor && <Link className="btn btn-primary" href="/donor-register">Register donor profile</Link>}
        </div>
        {donor && <><div className="panel-grid">{[["Received requests", "receivedRequests"], ["Pending", "pendingRequests"], ["Accepted", "acceptedRequests"], ["Declined", "declinedRequests"], ["Upcoming appointments", "upcomingAppointments"], ["Verified donations", "completedDonations"]].map(([label, key]) => <div className="mini-stat" key={key}><strong>{donorStats?.[key] ?? "—"}</strong><span>{label}</span></div>)}</div>
          <div className="request-list" style={{ marginTop: 18 }}>{matches.length ? matches.map(request => <article className="request-row" key={request._id}><div><strong>{request.requestId}</strong><p>{request.bloodGroup} · {request.city} · {request.priority}</p><small>Status: {request.status} · Your response: {request.donorResponse}</small></div>{request.donorResponse === "pending" && <div className="action-row"><button className="btn btn-primary" onClick={() => respond(request._id, "accepted")}>Accept</button><button className="btn btn-outline" onClick={() => respond(request._id, "declined")}>Decline</button></div>}</article>) : <p>No matching requests right now.</p>}</div>
          <div className="action-row"><Link className="btn btn-outline" href="/donor/dashboard">Donor dashboard</Link><Link className="btn btn-outline" href="/donor/request-history">Received request history</Link></div>
        </>}
      </section>}
    </div></section>
  </main></AuthGate>;
}
