"use client";
import { useEffect,useState } from "react";
import Link from "next/link";
import AuthGate from "@/src/components/AuthGate";
import { api } from "@/src/services/api";
export default function AdminDashboard(){
 const [data,setData]=useState(null);const [error,setError]=useState("");
 useEffect(()=>{api.get("/admin/dashboard").then(({data})=>setData(data)).catch(e=>setError(e.response?.data?.message||"Administrator access required"))},[]);
 return <AuthGate roles={["admin"]}><main><section className="inner-hero"><div className="eyebrow" style={{justifyContent:"center"}}>ADMIN CONTROL</div><h1>Platform overview</h1></section><section className="page-section"><div className="container">{error&&<div className="message error">{error}</div>}<nav className="admin-links"><Link href="/admin/donors">Donors</Link><Link href="/admin/users">Users</Link><Link href="/admin/requests">Requests</Link><Link href="/admin/appointments">Appointments</Link><Link href="/admin/donations">Donations</Link><Link href="/admin/reports">Reports</Link></nav>{data&&<><div className="panel-grid">{Object.entries(data.stats).map(([key,value])=><div className="mini-stat" key={key}><strong>{value}</strong><span>{key.replace(/([A-Z])/g," $1")}</span></div>)}</div><div className="panel-grid" style={{marginTop:18}}><div className="panel"><h2>Blood group distribution</h2>{data.bloodGroups.map(row=><p key={row._id}>{row._id}: {row.count}</p>)}</div><div className="panel"><h2>Donors by city</h2>{data.cities.map(row=><p key={row._id.city}>{row._id.city}, {row._id.state}: {row.count}</p>)}</div></div></>}</div></section></main></AuthGate>;
}
