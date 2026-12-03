const pool = require('./db');
const { faceMatch } = require('./faceMatch');
const { isPrivatePath } = require('./privateFiles');

const DOCUMENTS = {
  sa_id_book: { back: true },
  sa_id_card: { back: true },
  passport: { back: false },
  drivers_licence: { back: true },
};

const BANKS = [
  'Absa',
  'African Bank',
  'Capitec',
  'Discovery Bank',
  'FNB',
  'Investec',
  'Nedbank',
  'Standard Bank',
  'TymeBank',
];

function looksLikeCard(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let n = Number(digits[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

function testCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function startPhone(req, res) {
  const phone = String(req.body.phone || '').trim();
  if (phone.length < 8) return res.status(400).json({ error: 'Enter a phone number' });
  try {
    const code = testCode();
    const expires = new Date(Date.now() + 10 * 60 * 1000);
    await pool.query(`DELETE FROM phone_codes WHERE user_id = $1`, [req.user.id]);
    await pool.query(
      `INSERT INTO phone_codes (user_id, phone, code, expires_at) VALUES ($1, $2, $3, $4)`,
      [req.user.id, phone, code, expires]
    );
    res.json({
      mode: 'test',
      phone,
      test_code: code,
      note: 'Demo code. A real SMS provider plugs in here later. The code expires in 10 minutes.',
    });
  } catch (err) {
    console.error('startPhone failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function confirmPhone(req, res) {
  const code = String(req.body.code || '').trim();
  try {
    const result = await pool.query(
      `SELECT * FROM phone_codes WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [req.user.id]
    );
    const row = result.rows[0];
    if (!row || row.code !== code || new Date(row.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'That code is not valid' });
    }
    await pool.query(
      `UPDATE users SET phone = $1, phone_verified_at = NOW(), updated_at = NOW() WHERE id = $2`,
      [row.phone, req.user.id]
    );
    await pool.query(`DELETE FROM phone_codes WHERE user_id = $1`, [req.user.id]);
    res.json({ verified: true, mode: 'test' });
  } catch (err) {
    console.error('confirmPhone failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

async function submitIdentity(req, res) {
  const documentType = String(req.body.document_type || '');
  const spec = DOCUMENTS[documentType];
  const front = req.body.front;
  const back = req.body.back;
  const frames = Array.isArray(req.body.frames) ? req.body.frames : [];
  if (!spec) return res.status(400).json({ error: 'Choose a document type' });
  if (!req.body.popia_consent) return res.status(400).json({ error: 'POPIA consent is required' });
  if (!isPrivatePath(front)) return res.status(400).json({ error: 'Upload the document photo' });
  if (spec.back && !isPrivatePath(back)) return res.status(400).json({ error: 'Upload the back of the document' });
  if (frames.length < 2 || frames.some((frame) => !isPrivatePath(frame.path) || !frame.prompt)) {
    return res.status(400).json({ error: 'Complete the live selfie check' });
  }
  try {
    const match = await faceMatch({ documentPath: front, frames });
    await pool.query(
      `UPDATE users
       SET id_document_type = $1, id_document_url = $2, id_document_back_url = $3,
           selfie_url = $4, face_match_status = 'pending', id_review_status = 'pending',
           popia_consent_at = NOW(), updated_at = NOW()
       WHERE id = $5`,
      [documentType, front, spec.back ? back : null, frames[0].path, req.user.id]
    );
    await pool.query(`DELETE FROM liveness_frames WHERE user_id = $1`, [req.user.id]);
    for (let position = 0; position < frames.length; position += 1) {
      await pool.query(
        `INSERT INTO liveness_frames (user_id, path, prompt, position) VALUES ($1, $2, $3, $4)`,
        [req.user.id, frames[position].path, String(frames[position].prompt).slice(0, 80), position]
      );
    }
    res.json({
      id_review_status: 'pending',
      face_match_status: 'pending',
      mode: match.mode,
      provider: match.provider,
    });
  } catch (err) {
    const status = err.status || 500;
    if (status === 500) console.error('submitIdentity failed:', err.code || 'error');
    res.status(status).json({ error: err.status ? err.message : 'Something went wrong' });
  }
}

async function submitBank(req, res) {
  const holder = String(req.body.holder || '').trim();
  const bank = String(req.body.bank || '').trim();
  const accountType = req.body.account_type === 'savings' ? 'savings' : req.body.account_type === 'cheque' ? 'cheque' : '';
  const accountNumber = String(req.body.account_number || '').replace(/\s/g, '');
  const letter = req.body.letter;
  if (req.body.card || req.body.pan || req.body.cvv || req.body.cvc) {
    return res.status(400).json({ error: 'FelonzoBuy does not take card numbers' });
  }
  if (!holder || !BANKS.includes(bank) || !accountType) {
    return res.status(400).json({ error: 'Enter the account holder, bank, and account type' });
  }
  if (!/^\d{6,13}$/.test(accountNumber) || looksLikeCard(accountNumber)) {
    return res.status(400).json({ error: 'Enter a bank account number, not a card' });
  }
  if (!isPrivatePath(letter)) return res.status(400).json({ error: 'Upload a bank letter or statement header' });
  if (!req.body.popia_consent) return res.status(400).json({ error: 'POPIA consent is required' });
  try {
    await pool.query(
      `UPDATE users
       SET bank_name = $1, bank_account_type = $2, bank_account_number = $3,
           bank_account_last4 = $4, bank_letter_url = $5, bank_review_status = 'pending',
           popia_consent_at = COALESCE(popia_consent_at, NOW()), updated_at = NOW()
       WHERE id = $6`,
      [bank, accountType, accountNumber, accountNumber.slice(-4), letter, req.user.id]
    );
    res.json({ bank_review_status: 'pending', bank_account_last4: accountNumber.slice(-4), mode: 'test' });
  } catch (err) {
    console.error('submitBank failed:', err.code || 'error');
    res.status(500).json({ error: 'Something went wrong' });
  }
}

module.exports = { startPhone, confirmPhone, submitIdentity, submitBank, BANKS };
