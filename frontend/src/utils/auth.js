export function isDonorRole(role) {
  return role === "donor" || role === "both";
}

export function isRequesterRole(role) {
  return role === "user" || role === "requester" || role === "both";
}

export function dashboardPath(role) {
  if (role === "admin") return "/admin/dashboard";
  if (role === "donor") return "/donor/dashboard";
  if (role === "requester" || role === "both") return "/requester/dashboard";
  return "/dashboard";
}
