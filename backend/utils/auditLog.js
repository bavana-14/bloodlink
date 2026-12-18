const ActivityLog = require("../models/ActivityLog");

module.exports = function logActivity(actorId, action, resourceType, resourceId, details = {}) {
  return ActivityLog.create({ actorId, action, resourceType, resourceId, details });
};
