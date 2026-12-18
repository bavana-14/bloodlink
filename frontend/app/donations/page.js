"use client";
import { useEffect,useState } from "react";
import AuthGate from "@/src/components/AuthGate";
import { api } from "@/src/services/api";
export default function Donations(){
 const [rows,setRows]=useState([]);const [error,setError]=useState("");
 useEffect(()=>{api.get("/donations/history").then(({data})=>setRows(data.donations||[])).catch(e=>setError(e.response?.data?.message||"Unable to load donation history"))},[]);
 return <AuthGate roles={["user","donor"]}><main><section className="inner-hero"><div className="eyebrow" style={{justifyContent:"center"}}>DONATION RECORD</div><h1>Donation history</h1></section><section className="page-section"><div className="container panel">{error&&<div className="message error">{error}</div>}{rows.length?<table className="table"><thead><tr><th>Date</th><th>Donor / Request</th><th>Hospital</th><th>Units</th><th>Status</th><th>Verification</th></tr></thead><tbody>{rows.map(d=><tr key={d._id}><td>{new Date(d.donationDate).toLocaleDateString()}</td><td>{d.donorId?.fullName||d.requestId?.requestId||"—"}</td><td>{d.hospitalName}</td><td>{d.unitsDonated}</td><td>{d.donationStatus}</td><td>{d.verificationStatus}</td></tr>)}</tbody></table>:!error&&<p>No donation history available.</p>}</div></section></main></AuthGate>;
}
