import axios from 'axios';
import { logger } from '../utils/logger.js';

/**
 * Safaricom Daraja API (M-Pesa) Integration
 * Docs: https://developer.safaricom.co.ke/
 */
class MpesaService {
  constructor() {
    this.accessToken = null;
    this.tokenExpiry = 0;
  }

  get baseUrl() {
    return process.env.MPESA_ENVIRONMENT === 'production'
      ? 'https://api.safaricom.co.ke'
      : 'https://sandbox.safaricom.co.ke';
  }

  get consumerKey() { return process.env.MPESA_CONSUMER_KEY; }
  get consumerSecret() { return process.env.MPESA_CONSUMER_SECRET; }
  get shortcode() { return process.env.MPESA_SHORTCODE; }
  get passkey() { return process.env.MPESA_PASSKEY; }
  get callbackUrl() { return process.env.MPESA_CALLBACK_URL; }

  isConfigured() {
    return [
      this.consumerKey,
      this.consumerSecret,
      this.shortcode,
      this.passkey,
      this.callbackUrl,
    ].every((value) => value && !/your-|replace-with|yourdomain/i.test(value));
  }

  async getAccessToken() {
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    const auth = Buffer.from(`${this.consumerKey}:${this.consumerSecret}`).toString('base64');
    const { data } = await axios.get(`${this.baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
      headers: { Authorization: `Basic ${auth}` },
    });

    this.accessToken = data.access_token;
    this.tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;
    return this.accessToken;
  }

  generatePassword() {
    const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, -3);
    const password = Buffer.from(`${this.shortcode}${this.passkey}${timestamp}`).toString('base64');
    return { password, timestamp };
  }

  /**
   * STK Push - Send payment prompt to customer's phone
   */
  async stkPush({ phoneNumber, amount, reference, description }) {
    const token = await this.getAccessToken();
    const { password, timestamp } = this.generatePassword();

    const payload = {
      BusinessShortCode: this.shortcode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: Math.round(amount),
      PartyA: this.formatPhoneNumber(phoneNumber),
      PartyB: this.shortcode,
      PhoneNumber: this.formatPhoneNumber(phoneNumber),
      CallBackURL: this.callbackUrl,
      AccountReference: reference.slice(0, 12),
      TransactionDesc: description.slice(0, 13),
    };

    try {
      const { data } = await axios.post(
        `${this.baseUrl}/mpesa/stkpush/v1/processrequest`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (data.ResponseCode !== '0' || !data.CheckoutRequestID) {
        throw new Error(data.ResponseDescription || 'Safaricom rejected the STK request');
      }

      logger.info('M-Pesa STK Push initiated', {
        merchantRequestId: data.MerchantRequestID,
        checkoutRequestId: data.CheckoutRequestID,
      });

      return {
        success: data.ResponseCode === '0',
        merchantRequestId: data.MerchantRequestID,
        checkoutRequestId: data.CheckoutRequestID,
        responseCode: data.ResponseCode,
        responseDescription: data.ResponseDescription,
        customerMessage: data.CustomerMessage,
      };
    } catch (error) {
      logger.error('M-Pesa STK Push failed', error.response?.data || error.message);
      throw new Error(error.response?.data?.errorMessage || error.message || 'Failed to initiate M-Pesa payment');
    }
  }

  /**
   * Query STK Push status
   */
  async queryStkStatus(checkoutRequestId) {
    const token = await this.getAccessToken();
    const { password, timestamp } = this.generatePassword();

    const { data } = await axios.post(
      `${this.baseUrl}/mpesa/stkpushquery/v1/query`,
      {
        BusinessShortCode: this.shortcode,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId,
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );

    return {
      resultCode: data.ResultCode,
      resultDesc: data.ResultDesc,
      mpesaReceiptNumber: data.MpesaReceiptNumber,
      transactionDate: data.TransactionDate,
      phoneNumber: data.PhoneNumber,
      amount: data.Amount,
    };
  }

  formatPhoneNumber(phone) {
    let formatted = phone.replace(/\D/g, '');
    if (formatted.startsWith('0')) formatted = '254' + formatted.slice(1);
    if (formatted.startsWith('+')) formatted = formatted.slice(1);
    if (!formatted.startsWith('254')) formatted = '254' + formatted;
    return formatted;
  }
}

export const mpesaService = new MpesaService();
