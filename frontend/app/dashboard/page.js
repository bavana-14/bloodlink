"use client";
import { useEffect,useState } from "react";
import Link from "next/link";
import AuthGate from "@/src/components/AuthGate";
import MyRequests from "@/src/components/MyRequests";
import { api } from "@/src/services/api";
export default function Dashboard(){
 const [user,setUser]=useState(null);const [stats,setStats]=useState(null);const [error,setError]=useState("");
 useEffect(()=>{api.get("/auth/me").then(({data})=>setUser(data.user)).catch(()=>{});api.get("/dashboard").then(({data})=>setStats(data.stats)).catch(e=>setError(e.response?.data?.message||"Unable to load dashboard statistics"));},[]);
 return <AuthGate roles={["user"]}><main><section className="inner-hero"><div className="eyebrow" style={{justifyContent:"center"}}>MY BLOODLINK</div><h1>Welcome{user?.name?`, ${user.name}`:""}</h1><p>Your requests and account at a glance.</p></section><section className="page-section"><div className="container">
  {error&&<div className="message error">{error}</div>}<div className="panel-grid">{[["Registered donors","registeredDonors"],["Donor searches","totalSearches"],["Total requests","totalRequests"],["Pending requests","pendingRequests"],["Accepted responses","acceptedResponses"],["Verified donations","completedDonations"],["Upcoming appointments","upcomingAppointments"],["Unread notifications","unreadNotifications"]].map(([label,key])=><div className="mini-stat" key={key}><strong>{stats?.[key]??"—"}</strong><span>{label}</span></div>)}</div><div className="action-row page-shortcuts"><Link className="btn btn-outline" href="/find-donors">Find donors</Link><Link className="btn btn-outline" href="/general-request">General request</Link><Link className="btn btn-primary" href="/emergency/create">Create emergency request</Link></div>
  <div style={{marginTop:20}}><MyRequests/></div><div className="action-row page-shortcuts"><Link href="/profile">My profile</Link><Link href="/search-history">Search history</Link><Link href="/request-history">Request history</Link><Link href="/appointments">Appointments</Link><Link href="/notifications">Notifications</Link><Link href="/settings">Settings</Link></div>
 </div></section></main></AuthGate>;
}
