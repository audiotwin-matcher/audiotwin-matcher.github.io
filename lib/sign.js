// 與 Apps Script 之間的簽章（共用 PIN_SALT）
const crypto = require('crypto');
const salt = () => process.env.PIN_SALT || '';
module.exports = {
  pinHash: (ig, pin) => crypto.createHash('sha256').update(salt() + '|' + ig + '|' + pin, 'utf8').digest('base64'),
  sign: payload => crypto.createHmac('sha256', salt()).update(payload, 'utf8').digest('base64')
};
