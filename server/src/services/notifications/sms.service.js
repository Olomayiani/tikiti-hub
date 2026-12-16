import axios from 'axios';
import { logger } from '../../utils/logger.js';

// Configure with AfricasTalking or Twilio
export const sendTicketSMS = async ({ to, name, eventTitle, transactionRef }) => {
  try {
    // Example: AfricasTalking API
    /*
    await axios.post('https://api.africastalking.com/version1/messaging', {
      username: process.env.AT_USERNAME,
      to: [to],
      message: `Hi ${name}! Your ticket for ${eventTitle} is confirmed. Ref: ${transactionRef}. Check your email for the QR code. - TikitiHub`
    }, {
      headers: { 'ApiKey': process.env.AT_API_KEY }
    });
    */
    
    // Mock implementation for local dev
    logger.info(`SMS sent to ${to}: Hi ${name}! Ticket for ${eventTitle} confirmed. Ref: ${transactionRef}`);
  } catch (error) {
    logger.error('SMS sending failed:', error);
  }
};
