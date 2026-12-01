/**
 * Face match provider.
 *
 * The test stub does not compare a face. It only checks that a document photo
 * and liveness frames were sent, then leaves the check pending review.
 *
 * Replace `match` with a licensed provider when you go live. South African
 * options to evaluate: Smile ID, VerifyNow, Onfido, and AWS Rekognition.
 * A Department of Home Affairs / HANIS lookup has to go through a provider
 * that is licensed for that data. Do not call DHA directly from this app.
 */
async function faceMatch({ documentPath, frames }) {
  if (!documentPath || !Array.isArray(frames) || frames.length < 2) {
    const error = new Error('A document photo and liveness frames are required');
    error.status = 400;
    throw error;
  }
  return {
    provider: 'test',
    mode: 'test',
    status: 'pending',
  };
}

module.exports = { faceMatch };
