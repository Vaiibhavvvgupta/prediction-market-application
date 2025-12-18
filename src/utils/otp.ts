import crypto from 'crypto';

export const generateOTP = (length: number = 6): string => {
  const digits = '0123456789';
  let OTP = '';
  
  for (let i = 0; i < length; i++) {
    OTP += digits[Math.floor(Math.random() * 10)];
  }
  
  return OTP;
};

export const verifyOTP = (storedOTP: string, receivedOTP: string): boolean => {
  return storedOTP === receivedOTP;
};

export const generateSecureOTP = (length: number = 6): string => {
  const buffer = crypto.randomBytes(length);
  const digits = '0123456789';
  let OTP = '';
  
  for (let i = 0; i < length; i++) {
    OTP += digits[buffer[i] % 10];
  }
  
  return OTP;
};