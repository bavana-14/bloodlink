"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/src/services/api";
import { isDonorRole } from "@/src/utils/auth";

const initialForm = { name: "", phone: "", city: "", district: "", state: "", address: "", profileImage: "", age: "", bloodGroup: "", gender: "", lastDonationDate: "" };
export default function ProfileEditor() {
  const [form, setForm] = useState(initialForm);
  const [role, setRole] = useState("");
  const [hasDonorProfile, setHasDonorProfile] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    api.get("/auth/me").then(async ({ data }) => {
      if (!active) return;
      const user = data.user;
      setRole(user.role);
      setForm(current => ({ ...current, name: user.name || "", phone: user.phone || "", city: user.city || "", district: user.district || "", state: user.state || "", address: user.address || "", profileImage: user.profileImage || "" }));
      if (isDonorRole(user.role)) {
        try {
          const { data: donorData } = await api.get("/donors/mine");
          if (active) {
            const donor = donorData.donor;
            setHasDonorProfile(true);
            setForm(current => ({ ...current, name: donor.fullName || current.name, phone: donor.phone || current.phone, city: donor.city || current.city, district: donor.district || current.district, state: donor.state || current.state, address: donor.address || current.address, profileImage: donor.profileImage || current.profileImage, age: donor.age || "", bloodGroup: donor.bloodGroup || "", gender: donor.gender || "", lastDonationDate: donor.lastDonationDate ? new Date(donor.lastDonationDate).toISOString().slice(0, 10) : "" }));
          }
        } catch { if (active) setHasDonorProfile(false); }
      }
    }).catch(e => { if (active) setError(e.response?.data?.message || "Unable to load profile"); });
    return () => { active = false; };
  }, []);
  const save = async event => {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      await api.put("/auth/profile", { name: form.name, phone: form.phone, city: form.city, district: form.district, state: form.state, address: form.address, profileImage: form.profileImage });
      if (isDonorRole(role) && hasDonorProfile) {
        await api.put("/donors/profile", { fullName: form.name, phone: form.phone, city: form.city, district: form.district, state: form.state, address: form.address, profileImage: form.profileImage, age: Number(form.age), bloodGroup: form.bloodGroup, gender: form.gender, lastDonationDate: form.lastDonationDate || undefined });
      }
      setMessage("Profile saved.");
    } catch (e) { setError(e.response?.data?.message || "Unable to save profile"); }
    finally { setBusy(false); }
  };
  const fields = [["name", "Full name", "text"], ["phone", "Phone number", "tel"], ["city", "City", "text"], ["district", "District", "text"], ["state", "State", "text"], ["address", "Address", "text"], ["profileImage", "Profile image URL", "url"]];
  return <form className="form-shell" onSubmit={save}>{error && <div className="message error" role="alert">{error}</div>}{message && <div className="message success" role="status">{message}</div>}<div className="form-grid">
    {fields.map(([key, label, type]) => <div className="field" key={key}><label htmlFor={key}>{label}</label><input id={key} required={key === "name" || key === "phone"} type={type} value={form[key]} onChange={event => setForm({ ...form, [key]: event.target.value })}/></div>)}
    {isDonorRole(role) && hasDonorProfile && <><div className="field"><label htmlFor="age">Age</label><input id="age" required type="number" min="18" max="65" value={form.age} onChange={event => setForm({ ...form, age: event.target.value })}/></div><div className="field"><label htmlFor="bloodGroup">Blood group</label><select id="bloodGroup" required value={form.bloodGroup} onChange={event => setForm({ ...form, bloodGroup: event.target.value })}><option value="">Select</option>{["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(group => <option key={group}>{group}</option>)}</select></div><div className="field"><label htmlFor="gender">Gender</label><select id="gender" value={form.gender} onChange={event => setForm({ ...form, gender: event.target.value })}><option>Prefer not to say</option><option>Female</option><option>Male</option><option>Other</option></select></div><div className="field"><label htmlFor="lastDonationDate">Last donation date</label><input id="lastDonationDate" type="date" value={form.lastDonationDate} onChange={event => setForm({ ...form, lastDonationDate: event.target.value })}/></div></>}
  </div>{isDonorRole(role) && !hasDonorProfile && <p>No donor profile is registered. <Link href="/donor-register">Register donor profile</Link></p>}<button className="btn btn-primary form-submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button></form>;
}
