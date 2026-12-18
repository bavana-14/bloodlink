"use client";

import { useEffect, useState } from "react";
import AuthGate from "@/src/components/AuthGate";
import RequestHistoryPanel from "@/src/components/RequestHistoryPanel";
import { api } from "@/src/services/api";

const requestHistoryRoles = ["user", "requester", "donor", "both"];

function RequestHistoryContent() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/auth/me")
      .then(({ data }) => {
        if (active) setUser(data.user);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Unable to load your account.");
      });

    return () => {
      active = false;
    };
  }, []);

  if (error) return <main className="page-section"><div className="container"><div className="message error" role="alert">{error}</div></div></main>;
  if (!user) return <main className="page-section"><div className="container"><p>Loading request history…</p></div></main>;

  const donor = user.role === "donor";
  const both = user.role === "both";
  return (
    <main>
      <section className="inner-hero">
        <div className="eyebrow" style={{ justifyContent: "center" }}>{donor ? "DONOR REQUEST HISTORY" : "REQUEST HISTORY"}</div>
        <h1>{donor ? "Requests sent to you" : "Request history"}</h1>
      </section>
      <section className="page-section">
        <div className="container">{both ? <><RequestHistoryPanel audience="user" /><div style={{ marginTop: 24 }}><RequestHistoryPanel audience="donor" /></div></> : <RequestHistoryPanel audience={donor ? "donor" : "user"} />}</div>
      </section>
    </main>
  );
}

export default function RequestHistoryPage() {
  return <AuthGate roles={requestHistoryRoles}><RequestHistoryContent /></AuthGate>;
}
