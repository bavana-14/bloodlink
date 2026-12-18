"use client";
import { useState } from "react";
import { api } from "@/src/services/api";
export default function PasswordEditor(){
 const [oldPassword,setOld]=useState("");const [newPassword,setNew]=useState("");const [message,setMessage]=useState("");const [error,setError]=useState("");
 const submit=async e=>{e.preventDefault();setError("");setMessage("");try{const {data}=await api.put("/auth/password",{oldPassword,newPassword});setMessage(data.message);setOld("");setNew("")}catch(err){setError(err.response?.data?.message||"Unable to change password")}};
 return <form className="form-shell" onSubmit={submit}><h2>Change password</h2>{error&&<div className="message error">{error}</div>}{message&&<div className="message success">{message}</div>}<div className="field"><label>Current password</label><input type="password" minLength={8} required value={oldPassword} onChange={e=>setOld(e.target.value)}/></div><div className="field" style={{marginTop:14}}><label>New password</label><input type="password" minLength={8} required value={newPassword} onChange={e=>setNew(e.target.value)}/></div><button className="btn btn-primary form-submit">Update password</button></form>;
}
