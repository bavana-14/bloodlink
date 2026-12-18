"use client";
import { useEffect,useState } from "react";
import Link from "next/link";
import { api } from "@/src/services/api";
export default function MyRequests(){
  const [requests,setRequests]=useState([]);const [error,setError]=useState("");const [loading,setLoading]=useState(true);
  const load=()=>api.get("/requests/my-requests").then(({data})=>setRequests(data.requests||[])).catch(e=>setError(e.response?.data?.message||"Unable to load requests")).finally(()=>setLoading(false));
  useEffect(()=>{load()},[]);
  const cancel=async id=>{try{await api.patch(`/requests/${id}/cancel`);await load()}catch(e){setError(e.response?.data?.message||"Unable to cancel request")}};
  return <section className="panel"><h2>My blood requests</h2>{error&&<div className="message error">{error}</div>}{loading?<p>Loading requests…</p>:requests.length===0?<div className="empty-state"><p>No requests submitted yet.</p><Link className="btn btn-primary" href="/emergency/create">Create emergency request</Link></div>:<div className="request-list">{requests.map(r=><article className="request-row" key={r._id}><div><strong>{r.requestId||r.patientName}</strong><p>{r.bloodGroup} · {r.city} · {r.hospitalName}</p><small>Status: {r.status} · {new Date(r.createdAt).toLocaleDateString()}</small></div><div className="action-row"><Link className="btn btn-outline" href={`/requests/${r._id}`}>View</Link>{!["Cancelled","Fulfilled","Expired"].includes(r.status)&&<button className="btn btn-outline" onClick={()=>cancel(r._id)}>Cancel</button>}</div></article>)}</div>}</section>;
}
