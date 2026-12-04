// Collapse repeated spaces and trim leading/trailing whitespace
function normalizeText(text) {
  return String(text || '').trim().replace(/\s+/g, ' ');
}

// Escape regex characters so titles like "C++" or "[1, N]" match safely
function escapeRegex(text) {
  return String(text || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { normalizeText, escapeRegex };
