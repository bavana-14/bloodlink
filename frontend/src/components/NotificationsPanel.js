"use client";
import { useCallback,useEffect,useState } from "react";
import Link from "next/link";
import { api } from "@/src/services/api";
import { io } from "socket.io-client";
export default function NotificationsPanel(){
 const [items,setItems]=useState([]);const [error,setError]=useState("");const [role,setRole]=useState("");
 const load=useCallback(()=>api.get("/notifications").then(({data})=>setItems(data.notifications||[])).catch(e=>setError(e.response?.data?.message||"Unable to load notifications")),[]);
 useEffect(()=>{
  load();
  api.get("/auth/me").then(({data})=>setRole(data.user.role)).catch(()=>setRole(""));
  const socket=io(process.env.NEXT_PUBLIC_SOCKET_URL||"http://localhost:5000",{withCredentials:true});
  socket.on("notification",load);
  socket.on("emergency_request",load);
  return ()=>socket.disconnect();
 },[load]);
 const read=async id=>{try{await api.patch(`/notifications/${id}/read`);await load()}catch(e){setError(e.response?.data?.message||"Unable to update notification")}};
 const readAll=async()=>{try{await api.patch("/notifications/read-all");await load()}catch(e){setError(e.response?.data?.message||"Unable to update notifications")}};
 const respond=async(id,response)=>{try{await api.patch(`/requests/${id}/respond`,{response});await load()}catch(e){setError(e.response?.data?.message||"Unable to respond to request")}};
 const remove=async id=>{try{await api.delete(`/notifications/${id}`);await load()}catch(e){setError(e.response?.data?.message||"Unable to delete notification")}};
 return <section className="panel"><div className="panel-heading"><h2>Notifications</h2><button className="btn btn-outline" onClick={readAll} disabled={!items.some(item=>!item.read&&!item.isRead)}>Mark all read</button></div>{error&&<div className="message error">{error}</div>}{items.length===0?<p>No notifications yet.</p>:items.map(item=>{const requestId=typeof item.bloodRequest==="object"?item.bloodRequest?._id:item.bloodRequest;return <article className={`notification-row ${(item.read||item.isRead)?"read":""}`} key={item._id}><div><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.createdAt).toLocaleString()}</small>{requestId&&<p><Link href={`/requests/${requestId}`} onClick={()=>read(item._id)}>View request</Link></p>}</div><div className="action-row">{["donor","both"].includes(role)&&item.notificationType==="request"&&requestId&&<><button className="btn btn-primary" onClick={()=>respond(requestId,"accepted")}>Accept</button><button className="btn btn-outline" onClick={()=>respond(requestId,"declined")}>Decline</button></>}{!item.read&&!item.isRead&&<button className="btn btn-outline" onClick={()=>read(item._id)}>Mark read</button>}<button className="btn btn-outline" onClick={()=>remove(item._id)}>Delete</button></div></article>})}</section>;
}
