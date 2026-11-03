export function whatsappNumber(phone) {
  const value = String(phone ?? '').trim();
  if (!/^\+?[\d\s()-]+$/.test(value)) return '';
  const digits = value.replace(/\D/g, '');
  if (!value.startsWith('+') && /^[6-9]\d{9}$/.test(digits)) return '91' + digits;
  return /^[1-9]\d{10,14}$/.test(digits) ? digits : '';
}
