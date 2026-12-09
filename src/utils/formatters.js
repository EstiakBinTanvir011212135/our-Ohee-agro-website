const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBanglaDigits(value) {
  return String(value).replace(/\d/g, (digit) => BANGLA_DIGITS[Number(digit)]);
}

export function formatLocalizedNumber(value, language = 'bn') {
  const num = Number(value);
  if (Number.isNaN(num)) {
    return language === 'bn' ? toBanglaDigits(value) : String(value);
  }
  const formatted = new Intl.NumberFormat('en-IN').format(num);
  return language === 'bn' ? toBanglaDigits(formatted) : formatted;
}

export function formatPrice(amount, language = 'bn') {
  const formatted = formatLocalizedNumber(amount, language);
  return `৳${formatted}`;
}

export function formatWeight(kg, language = 'bn') {
  const formatted = formatLocalizedNumber(kg, language);
  return language === 'bn' ? `${formatted} কেজি` : `${formatted} kg`;
}
