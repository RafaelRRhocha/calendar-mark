export const AUTH_CONFIG = {
  email: 'calendar@admin.com',
  password: 'd3l0dWsgzGyha0N4y1ua',
};

export function validateCredentials(email: string, password: string): boolean {
  return email === AUTH_CONFIG.email && password === AUTH_CONFIG.password;
}
