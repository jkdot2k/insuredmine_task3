const express = require('express');
const Policy = require('../models/Policy');
const User = require('../models/User');
const router = express.Router();

router.get('/search', async (req, res) => {
  try {
    const username = req.query.username;
    if (!username) return res.status(400).json({ error: 'username is required' });

    const users = await User.find({
      $or: [
        { email: username },
        { firstName: { $regex: username, $options: 'i' } }
      ]
    });

    if (!users.length) return res.status(404).json({ error: 'User not found' });

    const userIds = users.map(u => u._id);
    const policies = await Policy.find({ userId: { $in: userIds } })
      .populate('userId', 'firstName email')
      .populate('agentId', 'name')
      .populate('accountId', 'accountName')
      .populate('carrierId', 'companyName')
      .populate('lobId', 'categoryName');

    res.json(policies);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/aggregate-by-user', async (req, res) => {
  try {
    const result = await Policy.aggregate([
      { $group: { _id: '$userId', totalPolicies: { $sum: 1 }, policyNumbers: { $push: '$policyNumber' } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: { _id: 0, user: { firstName: '$user.firstName', email: '$user.email' }, totalPolicies: 1, policyNumbers: 1 } }
    ]);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
