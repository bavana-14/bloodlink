"use client";
import { useEffect,useState } from "react";
import Link from "next/link";
import { api } from "@/src/services/api";
export default function DonorDetails({donorId}){
  const [donor,setDonor]=useState(null);
  const [error,setError]=useState("");
  useEffect(()=>{api.get(`/donors/${donorId}`).then(({data})=>setDonor(data.donor)).catch(e=>setError(e.response?.data?.message||"Unable to load donor profile"));},[donorId]);
  return <main><section className="inner-hero"><div className="eyebrow" style={{justifyContent:"center"}}>DONOR PROFILE</div><h1>{donor?.fullName||donor?.name||"Donor details"}</h1></section><section className="page-section"><div className="form-shell auth-shell">
    {error&&<div className="message error">{error}</div>}
    {!donor&&!error&&<p>Loading donor profile…</p>}
    {donor&&<><img className="donor-avatar" src={donor.profileImage||`https://ui-avatars.com/api/?name=${encodeURIComponent(donor.fullName||donor.name)}`} alt={`${donor.fullName||donor.name} profile`} style={{width:96,height:96}}/><h2>{donor.fullName||donor.name} <span className="donor-blood">{donor.bloodGroup}</span></h2><p>{donor.city}{donor.district?`, ${donor.district}`:""}{donor.state?`, ${donor.state}`:""}</p><p>Age: {donor.age} · {donor.available?"Available":"Not currently available"}</p><p>{donor.verificationStatus==="verified"?"Verified donor":"Verification pending"}</p>{donor.isDemo&&<div className="message success">DEMO DATA — fictional profile.</div>}<p>Contact details are shared only after a donor accepts a matched request and you select that donor.</p><Link className="btn btn-primary" href="/general-request">Create a blood request</Link><p><Link href="/find-donors">← Back to donor search</Link></p></>}
  </div></section></main>;
}
