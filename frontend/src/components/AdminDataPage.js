"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/src/services/api";

const config = {
  donors: { url: "/admin/donors", title: "Manage donors" },
  users: { url: "/admin/users", title: "Manage users" },
  requests: { url: "/admin/requests", title: "Manage requests" },
  appointments: { url: "/admin/appointments", title: "Manage appointments" },
  donations: { url: "/admin/donations", title: "Donation history" },
  reports: { url: "/admin/reports", title: "Reports and statistics" },
};

export default function AdminDataPage({ type }) {
  const settings = config[type];
  const [items, setItems] = useState([]);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    api.get(settings.url)
      .then(({ data }) => {
        setItems(data.donors || data.users || data.requests || data.appointments || data.donations || []);
        setReport(data);
      })
      .catch((requestError) => setError(requestError.response?.data?.message || "Administrator access required"))
      .finally(() => setLoading(false));
  }, [settings.url]);

  useEffect(() => {
    load();
  }, [load]);

  const verify = async (id, verificationStatus) => {
    try {
      await api.patch(`/admin/donors/${id}/verify`, { verificationStatus });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update donor");
    }
  };

  const suspend = async (user) => {
    try {
      await api.patch(`/admin/users/${user._id}/suspend`, { suspended: !user.suspended });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update user");
    }
  };

  const updateRequestStatus = async (id, status) => {
    try {
      await api.put(`/admin/requests/${id}/status`, { status });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update request");
    }
  };

  const updateAppointmentStatus = async (id, status) => {
    try {
      await api.patch(`/admin/appointments/${id}/status`, { status });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update appointment");
    }
  };

  const verifyDonation = async (id, verificationStatus) => {
    try {
      await api.patch(`/donations/${id}/verify`, { verificationStatus });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to verify donation");
    }
  };

  return (
    <main>
      <section className="inner-hero">
        <div className="eyebrow" style={{ justifyContent: "center" }}>ADMIN CONTROL</div>
        <h1>{settings.title}</h1>
      </section>
      <section className="page-section">
        <div className="container">
          <nav className="admin-links" aria-label="Admin navigation">
            <Link href="/admin/dashboard">Overview</Link>
            <Link href="/admin/donors">Donors</Link>
            <Link href="/admin/users">Users</Link>
            <Link href="/admin/requests">Requests</Link>
            <Link href="/admin/appointments">Appointments</Link>
            <Link href="/admin/donations">Donations</Link>
            <Link href="/admin/reports">Reports</Link>
          </nav>
          {error && <div className="message error" role="alert">{error}</div>}
          {loading ? (
            <p>Loading…</p>
          ) : type === "reports" ? (
            <div className="panel-grid">
              {[
                ["Blood groups", report?.bloodGroups],
                ["Cities", report?.cities],
                ["Request status", report?.requestStatuses],
              ].map(([label, rows]) => (
                <section className="panel" key={label}>
                  <h2>{label}</h2>
                  {(rows || []).map((row) => <p key={row._id}>{row._id}: {row.count}</p>)}
                </section>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="panel">No records found.</div>
          ) : (
            <div className="panel table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    {type === "donors" ? (
                      <><th>Donor</th><th>Group</th><th>Location</th><th>Verification</th><th>Actions</th></>
                    ) : type === "users" ? (
                      <><th>User</th><th>Email</th><th>Role</th><th>Actions</th></>
                    ) : type === "requests" ? (
                      <><th>Request</th><th>Group</th><th>Requester</th><th>Status</th><th>Update</th></>
                    ) : type === "appointments" ? (
                      <><th>Donor</th><th>Request</th><th>Proposed date</th><th>Status</th><th>Update</th></>
                    ) : (
                      <><th>Donor</th><th>Request</th><th>Date</th><th>Status</th><th>Verification</th><th>Confirmations</th></>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {items.map((row) => (
                    <tr key={row._id}>
                      {type === "donors" ? (
                        <>
                          <td>{row.fullName || row.name}{row.isDemo && " (DEMO)"}</td>
                          <td>{row.bloodGroup}</td>
                          <td>{row.city}, {row.state}</td>
                          <td>{row.verificationStatus}</td>
                          <td>
                            <div className="action-row">
                              <button className="btn btn-outline" onClick={() => verify(row._id, "verified")}>Verify</button>
                              <button className="btn btn-outline" onClick={() => verify(row._id, "rejected")}>Reject</button>
                            </div>
                          </td>
                        </>
                      ) : type === "users" ? (
                        <>
                          <td>{row.name}</td>
                          <td>{row.email}</td>
                          <td>{row.role}</td>
                          <td><button className="btn btn-outline" onClick={() => suspend(row)}>{row.suspended ? "Restore" : "Suspend"}</button></td>
                        </>
                      ) : type === "requests" ? (
                        <>
                          <td>{row.requestId}</td>
                          <td>{row.bloodGroup}</td>
                          <td>{row.requester?.name || "—"}</td>
                          <td>{row.status}</td>
                          <td>
                            <select value={row.status} onChange={(event) => updateRequestStatus(row._id, event.target.value)}>
                              {["Pending", "Donor Contacted", "Accepted", "Cancelled", "Expired"].map((status) => <option key={status}>{status}</option>)}
                            </select>
                          </td>
                        </>
                      ) : type === "appointments" ? (
                        <>
                          <td>{row.donorId?.fullName || "—"}</td>
                          <td>{row.requestId?.requestId || "—"}</td>
                          <td>{new Date(row.proposedDate).toLocaleString()}</td>
                          <td>{row.status}</td>
                          <td>
                            <select defaultValue="" onChange={(event) => {
                              if (event.target.value) updateAppointmentStatus(row._id, event.target.value);
                            }}>
                              <option value="" disabled>Admin action</option>
                              {["Cancelled", "Missed", "Completed"].map((status) => <option key={status}>{status}</option>)}
                            </select>
                          </td>
                        </>
                      ) : (
                        <>
                          <td>{row.donorId?.fullName || row.donorId?.donorId || "—"}</td>
                          <td>{row.requestId?.requestId || "—"}</td>
                          <td>{new Date(row.donationDate).toLocaleDateString()}</td>
                          <td>{row.donationStatus}</td>
                          <td>{row.verificationStatus}</td>
                          <td>
                            {row.donorConfirmed ? "Donor ✓" : "Donor pending"} · {row.requesterConfirmed ? "Requester ✓" : "Requester pending"}
                            {row.verificationStatus === "pending" && (
                              <div className="action-row">
                                <button className="btn btn-primary" onClick={() => verifyDonation(row._id, "verified")}>Verify</button>
                                <button className="btn btn-outline" onClick={() => verifyDonation(row._id, "rejected")}>Reject</button>
                              </div>
                            )}
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
