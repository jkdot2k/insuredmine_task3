const mongoose = require('mongoose');
const AccountSchema = new mongoose.Schema({ accountName: { type: String, required: true }, userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true } }, { timestamps: true });
AccountSchema.index({ accountName: 1, userId: 1 }, { unique: true });
module.exports = mongoose.model('Account', AccountSchema);
