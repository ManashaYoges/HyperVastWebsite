const express = require('express');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const OWNER_EMAIL = process.env.OWNER_EMAIL || 'hypervastglobal@gmail.com';

app.use(express.json());
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  return next();
});
app.use(express.static(__dirname));

function required(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEmailHtml(data) {
  const rows = [
    ['Name', data.name],
    ['Company', data.company],
    ['Email', data.email],
    ['Phone / WhatsApp', data.phone],
    ['Country', data.country],
    ['Destination Port', data.port],
    ['Product Interest', data.product],
    ['Message / Requirements', data.message]
  ];

  const tableRows = rows
    .map(([label, value]) => `
      <tr>
        <td style="padding:10px 12px;border:1px solid #e5e7eb;font-weight:700;color:#0d2748;">${escapeHtml(label)}</td>
        <td style="padding:10px 12px;border:1px solid #e5e7eb;color:#111827;">${escapeHtml(value || '-').replace(/\n/g, '<br>')}</td>
      </tr>
    `)
    .join('');

  return `
    <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111827;">
      <h2 style="color:#0d2748;margin:0 0 12px;">New Enquiry - Hypervast Global</h2>
      <p style="margin:0 0 18px;">A visitor submitted the enquiry form on the website.</p>
      <table style="border-collapse:collapse;width:100%;max-width:720px;">${tableRows}</table>
    </div>
  `;
}

app.post('/api/enquiry', async (req, res) => {
  const data = {
    name: String(req.body.name || '').trim(),
    company: String(req.body.company || '').trim(),
    email: String(req.body.email || '').trim(),
    phone: String(req.body.phone || '').trim(),
    country: String(req.body.country || '').trim(),
    port: String(req.body.port || '').trim(),
    product: String(req.body.product || '').trim(),
    message: String(req.body.message || '').trim()
  };

  if (!required(data.name) || !required(data.email) || !required(data.product)) {
    return res.status(400).json({
      success: false,
      message: 'Please fill in Name, Email and Product.'
    });
  }

  if (!required(process.env.SMTP_USER) || !required(process.env.SMTP_PASS)) {
    return res.status(500).json({
      success: false,
      message: 'Email is not configured on the server yet.'
    });
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  try {
    await transporter.sendMail({
      from: `"Hypervast Global Website" <${process.env.SMTP_USER}>`,
      to: OWNER_EMAIL,
      replyTo: data.email,
      subject: `New enquiry from ${data.name} - ${data.product}`,
      text: [
        'New Enquiry - Hypervast Global',
        '',
        `Name: ${data.name}`,
        `Company: ${data.company || '-'}`,
        `Email: ${data.email}`,
        `Phone / WhatsApp: ${data.phone || '-'}`,
        `Country: ${data.country || '-'}`,
        `Destination Port: ${data.port || '-'}`,
        `Product Interest: ${data.product}`,
        `Message / Requirements: ${data.message || '-'}`
      ].join('\n'),
      html: buildEmailHtml(data)
    });

    return res.json({
      success: true,
      message: 'Enquiry sent successfully.'
    });
  } catch (error) {
    console.error('Email send failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to send enquiry right now. Please email us directly.'
    });
  }
});

app.listen(PORT, () => {
  console.log(`Hypervast Global website running at http://localhost:${PORT}`);
});
