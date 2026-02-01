import nodemailer from 'nodemailer';
import { GLOBAL_ENV } from '../../config/env';

// Create reusable transporter object using Gmail SMTP
export const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: GLOBAL_ENV.EMAIL.USER,
    pass: GLOBAL_ENV.EMAIL.PASSWORD,
  },
});
