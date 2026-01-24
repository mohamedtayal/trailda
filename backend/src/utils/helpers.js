import { v4 as uuidv4 } from 'uuid';

export const generateId = () => uuidv4();

export const calculateAge = (birthdate) => {
  const today = new Date();
  const birth = new Date(birthdate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

export const sanitizeUser = (user) => {
  const { password_hash, ...safe } = user;
  return safe;
};

export const formatError = (message, errors = []) => ({
  success: false,
  message,
  errors
});

export const formatSuccess = (data, message = 'Success') => ({
  success: true,
  message,
  data
});
