const crypto = require('crypto');

const generateReferenceId = (prefix) => {
  const year = new Date().getFullYear();
  const randomCode = crypto.randomBytes(3).toString('hex').toUpperCase();
  const timestampPart = String(Date.now()).slice(-4);
  return `TT-${prefix}-${year}-${timestampPart}${randomCode}`;
};

module.exports = { generateReferenceId };
