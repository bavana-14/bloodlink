"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import AuthGate from "@/src/components/AuthGate";
import { api } from "@/src/services/api";

const initialForm = {
  patientName: "", bloodGroup: "", units: 1, hospitalName: "", hospitalAddress: "",
  city: "", district: "", state: "", contactNumber: "", requiredDate: "", preferredTime: "",
  priority: "Urgent", additionalInfo: "", consentToShareContact: false
};
const bloodGroups = ["A+","A-","B+","B-","AB+","AB-","O+","O-"];
const requesterRoles = ["user", "requester", "both"];

export default function BloodRequestForm({ requestType }) {
  const router = useRouter();
  const emergency = requestType === "EMERGENCY";
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const submit = async event => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post("/requests", { ...form, requestType, priority: emergency ? form.priority : "Normal" });
      router.push(`/requests/${data.request._id}`);
    } catch (e) {
      setError(e.response?.data?.message || "Unable to submit request.");
    } finally {
      setBusy(false);
    }
  };
  const fields = [
    ["patientName", "Patient name", "text"], ["bloodGroup", "Required blood group", "select"],
    ["units", "Required units", "number"], ["hospitalName", "Hospital name", "text"],
    ["hospitalAddress", "Hospital address", "text"], ["city", "City", "text"],
    ["district", "District", "text"], ["state", "State", "text"],
    ["contactNumber", "Contact number", "tel"], ["requiredDate", "Required date", "date"],
    ["preferredTime", "Preferred time", "time"]
  ];
  return <AuthGate roles={requesterRoles}><main><section className="inner-hero" style={emergency ? { background: "linear-gradient(135deg,#fff1f2,#fff7ed)" } : undefined}><div className="eyebrow" style={{ justifyContent: "center" }}>{emergency ? "URGENT REQUEST" : "GENERAL REQUEST"}</div><h1>{emergency ? "Get blood support quickly" : "Create a blood request"}</h1><p>{emergency ? "Submit an emergency request for potential donor matching." : "Share your blood requirement with eligible, consenting donors in your area."}</p></section><section className="page-section"><form className="form-shell" onSubmit={submit}>
    {error && <div className="message error" role="alert">{error}</div>}
    <div className="form-grid">{fields.map(([key, label, type]) => <div className="field" key={key}><label htmlFor={key}>{label}</label>{type === "select" ? <select id={key} required value={form[key]} onChange={event => set(key, event.target.value)}><option value="">Select</option>{bloodGroups.map(group => <option key={group}>{group}</option>)}</select> : <input id={key} required={key !== "preferredTime"} type={type} min={type === "number" ? 1 : undefined} onFocus={type === "date" ? event => { event.currentTarget.min = new Date().toISOString().slice(0, 10); } : undefined} value={form[key]} onChange={event => set(key, event.target.value)} />}</div>)}
      {emergency && <div className="field"><label htmlFor="priority">Emergency priority</label><select id="priority" value={form.priority} onChange={event => set("priority", event.target.value)}><option>Normal</option><option>Urgent</option><option>Critical</option></select></div>}
      <div className="field full"><label htmlFor="additionalInfo">Additional details</label><textarea id="additionalInfo" value={form.additionalInfo} onChange={event => set("additionalInfo", event.target.value)} /></div>
    </div>
    <label className="consent-setting" style={{ marginTop: 18 }}><input type="checkbox" checked={form.consentToShareContact} onChange={event => set("consentToShareContact", event.target.checked)} /> I consent to sharing my contact number with a donor I select after they accept.</label>
    <button disabled={busy} className="btn btn-primary form-submit">{busy ? "Submitting…" : emergency ? "Submit emergency request" : "Submit general request"}</button>
    <p style={{ fontSize: 12, color: "var(--muted)", textAlign: "center" }}>Potential matches do not establish clinical compatibility. A qualified hospital professional must confirm donor suitability. For urgent care, contact your hospital or local emergency services directly.</p>
  </form></section></main></AuthGate>;
}
