import axios from 'axios';
import { AppError } from '../utils/errors.js';

class PesapalService {
  constructor() {
    this.accessToken = null;
    this.tokenExpiry = 0;
  }

  get baseUrl() {
    return process.env.PESAPAL_ENVIRONMENT === 'production'
      ? 'https://pay.pesapal.com/v3'
      : 'https://cybqa.pesapal.com/pesapalv3';
  }

  isConfigured() {
    return Boolean(
      process.env.PESAPAL_CONSUMER_KEY
      && process.env.PESAPAL_CONSUMER_SECRET
      && process.env.PESAPAL_IPN_ID
      && process.env.FRONTEND_URL,
    );
  }

  async getAccessToken() {
    if (!this.isConfigured()) {
      throw new AppError('Card payments are not configured. Please contact the event organizer.', 503, 'CARD_PAYMENTS_UNAVAILABLE');
    }
    if (this.accessToken && Date.now() < this.tokenExpiry) return this.accessToken;

    const { data } = await axios.post(`${this.baseUrl}/api/Auth/RequestToken`, {
      consumer_key: process.env.PESAPAL_CONSUMER_KEY,
      consumer_secret: process.env.PESAPAL_CONSUMER_SECRET,
    }, { headers: { Accept: 'application/json', 'Content-Type': 'application/json' } });

    if (!data.token) throw new AppError(data.message || 'Could not authenticate with the card provider.', 502, 'CARD_PROVIDER_AUTH_FAILED');
    this.accessToken = data.token;
    this.tokenExpiry = Date.parse(data.expiryDate) || Date.now() + 4 * 60 * 1000;
    return this.accessToken;
  }

  async submitOrder({ transactionRef, amount, description, buyerName, buyerEmail, phoneNumber }) {
    const token = await this.getAccessToken();
    const [firstName, ...lastName] = buyerName.trim().split(/\s+/);
    const { data } = await axios.post(`${this.baseUrl}/api/Transactions/SubmitOrderRequest`, {
      id: transactionRef,
      currency: 'KES',
      amount: Number((amount / 100).toFixed(2)),
      description: description.slice(0, 50),
      callback_url: `${process.env.FRONTEND_URL.split(',')[0].trim()}/payment-return?transactionRef=${encodeURIComponent(transactionRef)}`,
      notification_id: process.env.PESAPAL_IPN_ID,
      billing_address: {
        email_address: buyerEmail,
        phone_number: phoneNumber || '',
        country_code: 'KE',
        first_name: firstName,
        last_name: lastName.join(' '),
      },
    }, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json' } });

    if (!data.order_tracking_id || !data.redirect_url) {
      throw new AppError(data.message || 'The card provider did not return a checkout link.', 502, 'CARD_CHECKOUT_FAILED');
    }
    return data;
  }

  async getTransactionStatus(orderTrackingId) {
    const token = await this.getAccessToken();
    const { data } = await axios.get(`${this.baseUrl}/api/Transactions/GetTransactionStatus`, {
      params: { orderTrackingId },
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    return data;
  }
}

export const pesapalService = new PesapalService();
