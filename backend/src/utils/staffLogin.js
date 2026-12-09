const aliasDomain = 'staff.scango.invalid';

function staffLoginEmail(value) {
  const login = String(value || '').trim().toLowerCase();
  if (login.includes('@')) return login;
  if (!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(login)) {
    throw Object.assign(new Error('Use a work email or a username with 3 to 40 letters, numbers, dots, dashes or underscores.'), { statusCode: 400 });
  }
  return login + '@' + aliasDomain;
}

function staffUsername(email) {
  return email?.endsWith('@' + aliasDomain) ? email.slice(0, -(aliasDomain.length + 1)) : email;
}

module.exports = { staffLoginEmail, staffUsername };
