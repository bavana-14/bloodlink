// Matching is restricted to conventional red-cell compatibility for potential outreach.
// Final suitability must always be confirmed by hospital professionals.
const compatibility = {
 "A+": ["A+","A-","O+","O-"], "A-": ["A-","O-"], "B+": ["B+","B-","O+","O-"],
 "B-": ["B-","O-"], "AB+": ["A+","A-","B+","B-","AB+","AB-","O+","O-"],
 "AB-": ["A-","B-","AB-","O-"], "O+": ["O+","O-"], "O-": ["O-"]
};
exports.compatibleDonorGroups = recipient => compatibility[recipient] || [];
