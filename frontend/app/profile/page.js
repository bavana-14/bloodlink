"use client";
import { useEffect,useState } from "react";
import Link from "next/link";
import AuthGate from "@/src/components/AuthGate";
import { api } from "@/src/services/api";
export default function Profile(){
 const [user,setUser]=useState(null);
 useEffect(()=>{api.get("/auth/me").then(({data})=>setUser(data.user))},[]);
 return <AuthGate><main><section className="inner-hero"><div className="eyebrow" style={{justifyContent:"center"}}>MY ACCOUNT</div><h1>My profile</h1></section><section className="page-section"><div className="form-shell auth-shell">{user?<><h2>{user.fullName||user.name}</h2><p>{user.email}</p><p>{user.phone}</p><p>{user.city}{user.state?`, ${user.state}`:""}</p><div className="action-row"><Link className="btn btn-primary" href="/profile/edit">Edit profile</Link><Link className="btn btn-outline" href="/settings">Settings</Link></div></>:<p>Loading profile…</p>}</div></section></main></AuthGate>;
}
