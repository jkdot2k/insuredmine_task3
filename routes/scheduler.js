const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const schedule = require('node-schedule');

function scheduleMessage(msgDoc) {
  const when = msgDoc.scheduledFor;
  if (when <= new Date()) return;
  schedule.scheduleJob(when, async () => {
    console.log(`📩 [Scheduled] ${msgDoc.message} — ${new Date().toLocaleString()}`);
  });
}

async function rehydratePendingJobs() {
  try {
    const pending = await Message.find({ scheduledFor: { $gt: new Date() } });
    pending.forEach(scheduleMessage);
    console.log(`🔁 Rehydrated ${pending.length} pending scheduled messages.`);
  } catch (err) {
    console.error('Error rehydrating jobs:', err.message);
  }
}

router.rehydratePendingJobs = rehydratePendingJobs;

router.post('/', async (req, res) => {
  try {
    const { message, day, time } = req.body;
    if (!message || !day || !time) return res.status(400).json({ error: 'message, day, and time are required.' });

    const scheduleTime = new Date(`${day}T${time}:00`);
    if (isNaN(scheduleTime.getTime())) return res.status(400).json({ error: 'Invalid date or time format.' });

    const newMsg = new Message({ message, scheduledFor: scheduleTime });
    await newMsg.save();
    scheduleMessage(newMsg);
    res.json({ success: true, scheduledFor: scheduleTime.toISOString(), id: newMsg._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
