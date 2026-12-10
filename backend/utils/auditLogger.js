const AuditLog = require('../models/AuditLog');

const logAudit = async ({ action, entityType, entityId = '', user = null, details = {}, req = null }) => {
  try {
    await AuditLog.create({
      action,
      entityType,
      entityId: entityId ? String(entityId) : '',
      performedBy: user ? user._id : null,
      actorRole: user ? user.role : 'system',
      actorName: user ? user.name : 'System',
      details,
      ipAddress: req ? req.ip || req.headers['x-forwarded-for'] || '' : '',
    });
  } catch (err) {
    console.error('AuditLog write error:', err.message);
  }
};

module.exports = { logAudit };
