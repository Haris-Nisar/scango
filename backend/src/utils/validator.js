/**
 * Input Validation Utilities for Auth & User Management
 */

const isValidEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};

const isValidPhone = (phone) => {
  if (!phone || typeof phone !== 'string') return false;
  // Accepts Pakistani local or international format e.g. 03154630125, +923154630125, 0334 6479600
  const phoneRegex = /^(\+92|0)?3[0-9]{2}[-\s]?[0-9]{7}$/;
  return phoneRegex.test(phone.trim());
};

const validateRegisterProfileInput = (data) => {
  const errors = [];

  if (!data || typeof data !== 'object') {
    return { isValid: false, errors: ['Request body must be a JSON object'] };
  }

  // UID
  if (!data.uid || typeof data.uid !== 'string' || data.uid.trim().length === 0) {
    errors.push('Field "uid" is required and must be a non-empty string');
  }

  // Full Name
  if (!data.full_name || typeof data.full_name !== 'string' || data.full_name.trim().length < 2) {
    errors.push('Field "full_name" is required and must be at least 2 characters');
  }

  // Email
  if (!isValidEmail(data.email)) {
    errors.push('Field "email" is required and must be a valid email address');
  }

  // Phone (optional or validated if present)
  if (data.phone && !isValidPhone(data.phone)) {
    errors.push('Field "phone" must be a valid Pakistani mobile number (+923... or 03...)');
  }

  // Role: Only CUSTOMER can self-register
  if (data.role && data.role !== 'CUSTOMER') {
    errors.push('Self-registration role must be "CUSTOMER". Staff roles require administrative assignment.');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

module.exports = {
  isValidEmail,
  isValidPhone,
  validateRegisterProfileInput,
};
