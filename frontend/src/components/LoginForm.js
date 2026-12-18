"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye,EyeOff } from "lucide-react";
import { login } from "@/src/services/authService";
import { dashboardPath } from "@/src/utils/auth";
export default function LoginForm({registered}){
  const router=useRouter();
  const [form,setForm]=useState({email:"",password:""});
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [visible,setVisible]=useState(false);
  const submit=async event=>{
    event.preventDefault();setError("");setBusy(true);
    try{const {data}=await login(form);router.replace(dashboardPath(data.user.role));}
    catch(err){setError(err.response?.status===401?"Invalid email or password.":err.response?.data?.message||"Login failed.");}
    finally{setBusy(false);}
  };
  return <main><section className="inner-hero"><div className="eyebrow" style={{justifyContent:"center"}}>WELCOME BACK</div><h1>Log in to BloodLink</h1></section><section className="page-section"><form className="form-shell auth-shell" onSubmit={submit}>
    {error&&<div className="message error" role="alert">{error}</div>}{registered&&<div className="message success" role="status">Account created successfully. Please log in.</div>}
    <div className="field"><label htmlFor="email">Email</label><input id="email" required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></div>
    <div className="field" style={{marginTop:16}}><label htmlFor="password">Password</label><div className="password-input"><input id="password" required type={visible?"text":"password"} value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/><button type="button" aria-label={visible?"Hide password":"Show password"} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>
    <button disabled={busy} className="btn btn-primary form-submit">{busy?"Logging in…":"Log in"}</button>
    <p style={{textAlign:"center",fontSize:13}}>New to BloodLink? <Link href="/register" style={{color:"var(--primary)",fontWeight:700}}>Create account</Link></p>
  </form></section></main>;
}
