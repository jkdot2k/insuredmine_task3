const { parentPort, workerData } = require('worker_threads');
const XLSX = require('xlsx');
const { parse } = require('csv-parse/sync');
const iconv = require('iconv-lite');
const mongoose = require('mongoose');

// require models
const Agent = require('../models/Agent');
const User = require('../models/User');
const Account = require('../models/Account');
const LOB = require('../models/LOB');
const Carrier = require('../models/Carrier');
const Policy = require('../models/Policy');

(async () => {
  try {
    const { fileBuffer, filename, mongoUri } = workerData;
    if (!mongoUri) {
      parentPort.postMessage({ success: false, error: 'mongoUri missing in workerData' });
      return;
    }
    await mongoose.connect(mongoUri);
    console.log('Worker connected to MongoDB');
    let rows = [];
    const ext = filename.split('.').pop().toLowerCase();
    if (ext === 'xlsx' || ext === 'xls') {
      const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      rows = XLSX.utils.sheet_to_json(sheet);
    } else {
      const text = iconv.decode(fileBuffer, 'utf8');
      const delimiter = text.includes('\t') ? '\t' : ',';
      rows = parse(text, { columns: true, skip_empty_lines: true, delimiter });
    }
    if (!rows.length) {
      parentPort.postMessage({ success: true, inserted: 0 }); return;
    }
    let inserted = 0;
    for (const r of rows) {
      const record = {};
      for (const key in r) record[key.trim().toLowerCase()] = r[key];
      const agent = await Agent.findOneAndUpdate({ name: record['agent'] }, { name: record['agent'] }, { upsert: true, new: true });
      const user = await User.findOneAndUpdate({ email: record['email'] }, {
        firstName: record['firstname'] || record['first_name'] || 'Unknown',
        dob: record['dob'] ? new Date(record['dob']) : null,
        address: record['address'],
        phone: record['phone'],
        state: record['state'],
        zipCode: record['zip'] || record['zipcode'],
        gender: record['gender'],
        userType: record['usertype']
      }, { upsert: true, new: true });
      const account = await Account.findOneAndUpdate({ accountName: record['account_name'] || record['accountname'], userId: user._id }, { accountName: record['account_name'] || record['accountname'], userId: user._id }, { upsert: true, new: true });
      const lob = await LOB.findOneAndUpdate({ categoryName: record['category_name'] || record['categoryname'] }, { categoryName: record['category_name'] || record['categoryname'] }, { upsert: true, new: true });
      const carrier = await Carrier.findOneAndUpdate({ companyName: record['company_name'] || record['companyname'] }, { companyName: record['company_name'] || record['companyname'] }, { upsert: true, new: true });
      await Policy.findOneAndUpdate({ policyNumber: record['policy_number'] || record['policynumber'] }, {
        policyNumber: record['policy_number'] || record['policynumber'],
        policyStartDate: record['policy_start_date'] ? new Date(record['policy_start_date']) : null,
        policyEndDate: record['policy_end_date'] ? new Date(record['policy_end_date']) : null,
        userId: user._id,
        agentId: agent._id,
        accountId: account._id,
        carrierId: carrier._id,
        lobId: lob._id
      }, { upsert: true, new: true });
      inserted++;
    }
    parentPort.postMessage({ success: true, inserted });
    await mongoose.disconnect();
  } catch (err) {
    parentPort.postMessage({ success: false, error: err.message });
  }
})();
