/* =========================================================================
   api/book.js
   Single shared backend endpoint for both fizik.html (Egypt) and
   Equera.html (Saudi Arabia). Both pages POST here as /api/book, tagged
   with which clinic they came from, and this forwards the booking to
   the correct branch's WhatsApp number using CallMeBot.

   DEPLOYMENT:
     This file already lives at the right path — api/book.js — for a
     Vercel project rooted at this same folder (the one containing
     index.html, split.html, fizik.html, Equera.html, etc). Deploy that
     whole folder as-is and Vercel will expose this as /api/book
     automatically. No extra configuration needed.

   SETUP PER BRANCH:
     Each branch's WhatsApp number must first activate CallMeBot itself
     (message the CallMeBot number from that phone, following their
     instructions) to receive its own apikey. Only then can this code
     send messages to it. Fill in each branch's real phone + apikey
     below — branch ids (b1, b2, ...) must match the ones used in each
     clinic's own HTML file (BRANCH_DAYS / branchNames).
   ========================================================================= */

/* ---------------------------------------------------------------
   ✏️  EDIT YOUR BRANCH WHATSAPP NUMBERS HERE
   phone  = the branch's WhatsApp number, digits only, country code
            first, no "+" and no leading 00 (e.g. Egypt: 201063682701)
   apikey = the apikey that branch's phone received after activating
            CallMeBot (see the CallMeBot activation message)
   --------------------------------------------------------------- */
const CLINICS = {
  fizik: {
    b1: { phone: '201063682701', apikey: '8169108' }, // ← Sheraton Branch — REPLACE with its own number/apikey
    b2: { phone: '201063682701',             apikey: '8169108'         }, // ← Sheikh Zayed Branch
    b3: { phone: '201063682701',             apikey: '8169108'         }, // ← Tagmoaa Branch
    b4: { phone: '201063682701',             apikey: '8169108'         }, // ← Madinaty Branch
  },
  equera: {
    b1: { phone: '201063682701', apikey: '8169108' }, // ← Al Tababba Medical Center
    b2: { phone: '201063682701', apikey: '8169108' }, // ← Equera Aura Gym Branch
  },
};
/* --------------------------------------------------------------- */

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const {
    clinic,
    branchId,
    branchName,
    day,
    time,
    patientName,
    patientPhone,
    notes,
  } = req.body || {};

  const branchTable = CLINICS[clinic];
  if (!branchTable) {
    return res.status(400).json({ error: 'Unknown clinic' });
  }

  const target = branchTable[branchId];
  if (!target || !target.phone || !target.apikey) {
    return res.status(400).json({ error: 'Unknown or unconfigured branch' });
  }

  const clinicLabel = clinic === 'fizik' ? 'Fizik' : 'Equera';
  const message =
    `New booking — ${clinicLabel} (${branchName || branchId})\n` +
    `Day: ${day}, ${time}\n` +
    `Patient: ${patientName}\n` +
    `Phone: ${patientPhone}\n` +
    `Reason: ${notes || '—'}`;

  const url =
    `https://api.callmebot.com/whatsapp.php` +
    `?phone=${encodeURIComponent(target.phone)}` +
    `&text=${encodeURIComponent(message)}` +
    `&apikey=${encodeURIComponent(target.apikey)}`;

  try {
    const response = await fetch(url);
    const result = await response.text();
    return res.status(200).json({ ok: true, result });
  } catch (err) {
    return res.status(502).json({ ok: false, error: 'Failed to reach CallMeBot' });
  }
}