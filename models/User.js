const mongoose = require('mongoose');
const UserSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  dob: Date,
  address: String,
  phone: String,
  state: String,
  zipCode: String,
  email: { type: String, required: true, unique: true, index: true },
  gender: String,
  userType: String
}, { timestamps: true });
module.exports = mongoose.model('User', UserSchema);
