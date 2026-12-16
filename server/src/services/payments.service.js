import { prisma } from '../config/db.js';
import { v4 as uuidv4 } from 'uuid';
import { AppError, NotFoundError } from '../utils/errors.js';
import { generateSecureQrCode } from './qr.service.js';
import { sendTicketEmail } from './notifications/email.service.js';
import { sendTicketSMS } from './notifications/sms.service.js';
import { cacheService } from './cache.service.js';
import { mpesaService } from './mpesa.service.js';
import { pesapalService } from './pesapal.service.js';

const createTransactionRef = () => `TKT-${uuidv4().replaceAll('-', '').toUpperCase()}`;

const ticketTypesForEvent = (event) => (
  Array.isArray(event.ticketTypes) && event.ticketTypes.length > 0
    ? event.ticketTypes
    : [{ id: 'regular', name: 'Regular Ticket', price: event.ticketPrice, tickets: event.totalTickets }]
);

export const paymentsService = {
  async getPublishedEvent(eventId) {
    const event = await prisma.event.findFirst({
      where: { id: eventId, isPublished: true, status: 'PUBLISHED' },
    });
    if (!event) throw new NotFoundError('Event');
    return event;
  },

  async initiatePublicMpesa(data) {
    const event = await this.getPublishedEvent(data.eventId);
    return this.initiateMpesa(event.tenantId, data);
  },

  async initiatePublicPaybill(data) {
    const event = await this.getPublishedEvent(data.eventId);
    return this.initiatePaybill(event.tenantId, data);
  },

  async initiatePublicCard(data) {
    const event = await this.getPublishedEvent(data.eventId);
    return this.initiateCard(event.tenantId, data);
  },

  async initiatePublicBank(data) {
    const event = await this.getPublishedEvent(data.eventId);
    return this.initiateBankTransfer(event.tenantId, data);
  },

  async createTicketPayment(tenantId, data, provider) {
    const event = await prisma.event.findFirst({
      where: { id: data.eventId, tenantId, status: 'PUBLISHED', isPublished: true },
    });
    if (!event) throw new NotFoundError('Event');

    const ticketTypes = ticketTypesForEvent(event);
    const selectedTickets = data.tickets.map(({ ticketTypeId, quantity }) => {
      const ticketType = ticketTypes.find((type) => type.id === ticketTypeId);
      if (!ticketType) throw new AppError('One or more selected ticket types are no longer available.', 400, 'INVALID_TICKET_TYPE');
      return {
        ticketTypeId,
        name: ticketType.name,
        quantity,
        unitPrice: ticketType.price,
        capacity: ticketType.tickets,
      };
    });
    const quantity = selectedTickets.reduce((sum, ticket) => sum + ticket.quantity, 0);

    if (event.soldTickets + quantity > event.totalTickets) {
      throw new AppError('Not enough tickets available', 400, 'SOLD_OUT');
    }

    const completedPayments = await prisma.payment.findMany({
      where: { eventId: event.id, status: 'COMPLETED' },
      select: { metadata: true },
    });
    const soldByType = new Map();
    for (const completedPayment of completedPayments) {
      const metadata = completedPayment.metadata || {};
      const selections = metadata.tickets || [{
        ticketTypeId: 'regular',
        quantity: Number(metadata.quantity || 0),
      }];
      for (const selection of selections) {
        soldByType.set(selection.ticketTypeId, (soldByType.get(selection.ticketTypeId) || 0) + selection.quantity);
      }
    }

    for (const ticket of selectedTickets) {
      const typeSold = soldByType.get(ticket.ticketTypeId) || 0;
      if (typeSold + ticket.quantity > ticket.capacity) {
        throw new AppError(`Not enough ${ticket.name} tickets available`, 400, 'TICKET_TYPE_SOLD_OUT');
      }
    }

    const subtotal = selectedTickets.reduce((sum, ticket) => sum + ticket.unitPrice * ticket.quantity, 0);
    const fee = Math.round((subtotal / 100) * 0.025) * 100;
    const transactionRef = createTransactionRef();
    const payment = await prisma.payment.create({
      data: {
        tenantId,
        eventId: event.id,
        transactionRef,
        provider,
        amount: subtotal + fee,
        fee,
        netAmount: subtotal,
        currency: 'KES',
        status: 'PENDING',
        phoneNumber: data.phoneNumber,
        metadata: {
          eventId: event.id,
          quantity,
          tickets: selectedTickets.map(({ ticketTypeId, name, quantity: count, unitPrice }) => ({
            ticketTypeId,
            name,
            quantity: count,
            unitPrice,
          })),
          buyerName: data.buyerName,
          buyerEmail: data.buyerEmail,
          buyerPhone: data.phoneNumber,
        },
      },
    });
    await cacheService.clear('admin:');
    return { payment, event };
  },

  async initiateMpesa(tenantId, data) {
    if (!mpesaService.isConfigured()) {
      throw new AppError('M-Pesa prompt payments are not configured. Please contact the event organizer.', 503, 'MPESA_UNAVAILABLE');
    }
    const { payment, event } = await this.createTicketPayment(tenantId, data, 'MPESA');
    try {
      const response = await mpesaService.stkPush({
        phoneNumber: data.phoneNumber,
        amount: payment.amount / 100,
        reference: payment.transactionRef,
        description: `Tickets for ${event.title}`,
      });
      return await prisma.payment.update({
        where: { id: payment.id },
        data: {
          providerRef: response.checkoutRequestId,
          metadata: { ...payment.metadata, ...response },
        },
      });
    } catch (error) {
      await prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
      throw error;
    }
  },

  async initiatePaybill(tenantId, data) {
    const paybillNumber = process.env.MPESA_PAYBILL_NUMBER?.trim();
    if (!paybillNumber) {
      throw new AppError('M-Pesa Paybill is not configured. Please contact the event organizer.', 503, 'PAYBILL_UNAVAILABLE');
    }
    const { payment } = await this.createTicketPayment(tenantId, data, 'MPESA_PAYBILL');
    return { ...payment, paybillNumber, accountReference: payment.transactionRef.slice(-12) };
  },

  async initiateCard(tenantId, data) {
    if (!pesapalService.isConfigured()) {
      throw new AppError('Card payments are not configured. Please contact the event organizer.', 503, 'CARD_PAYMENTS_UNAVAILABLE');
    }
    const { payment, event } = await this.createTicketPayment(tenantId, data, 'PESAPAL');
    try {
      const order = await pesapalService.submitOrder({
        transactionRef: payment.transactionRef,
        amount: payment.amount,
        description: `Tickets for ${event.title}`,
        buyerName: data.buyerName,
        buyerEmail: data.buyerEmail,
        phoneNumber: data.phoneNumber,
      });
      const updatedPayment = await prisma.payment.update({
        where: { id: payment.id },
        data: {
          providerRef: order.order_tracking_id,
          metadata: { ...payment.metadata, merchantReference: order.merchant_reference },
        },
      });
      return { ...updatedPayment, redirectUrl: order.redirect_url };
    } catch (error) {
      await prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
      throw error;
    }
  },

  async initiateBankTransfer(tenantId, data) {
    const tickets = data.tickets || [{ ticketTypeId: 'regular', quantity: data.quantity }];
    const { payment } = await this.createTicketPayment(tenantId, { ...data, tickets }, 'BANK');
    return prisma.payment.update({ where: { id: payment.id }, data: { bankName: data.bankName } });
  },

  async list(tenantId, { page = 1, limit = 20, status } = {}) {
    const where = { tenantId, ...(status ? { status: status.toUpperCase() } : {}) };
    const [payments, total] = await Promise.all([
      prisma.payment.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: Math.min(Number(limit), 100), include: { event: { select: { title: true } } } }),
      prisma.payment.count({ where }),
    ]);
    return { payments, pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / limit) } };
  },

  async handleMpesaCallback(payload) {
    const callback = payload?.Body?.stkCallback;
    if (!callback?.CheckoutRequestID) throw new AppError('Invalid M-Pesa callback', 400, 'INVALID_CALLBACK');
    const payment = await prisma.payment.findFirst({ where: { providerRef: callback.CheckoutRequestID, provider: 'MPESA' } });
    if (!payment) throw new NotFoundError('Payment');
    if (payment.status === 'COMPLETED') return;
    if (Number(callback.ResultCode) === 0) {
      const callbackItems = new Map((callback.CallbackMetadata?.Item || []).map(({ Name, Value }) => [Name, Value]));
      const amount = Number(callbackItems.get('Amount'));
      const receiptNumber = callbackItems.get('MpesaReceiptNumber');
      const phoneNumber = callbackItems.get('PhoneNumber');
      if (
        Math.round(amount * 100) !== payment.amount
        || !receiptNumber
        || mpesaService.formatPhoneNumber(String(phoneNumber || '')) !== mpesaService.formatPhoneNumber(payment.phoneNumber || '')
      ) {
        throw new AppError('M-Pesa callback did not match the pending payment.', 400, 'PAYMENT_CALLBACK_MISMATCH');
      }
      await prisma.payment.update({
        where: { id: payment.id },
        data: { metadata: { ...payment.metadata, mpesaReceiptNumber: receiptNumber } },
      });
      await this.completePayment(payment.id);
    }
    else await prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
  },

  async confirmPaybillPayment(tenantId, paymentId) {
    const payment = await prisma.payment.findFirst({
      where: { id: paymentId, tenantId, provider: 'MPESA_PAYBILL', status: 'PENDING' },
    });
    if (!payment) throw new NotFoundError('Pending Paybill payment');
    return this.completePayment(payment.id);
  },

  async verifyPesapalPayment(orderTrackingId, merchantReference) {
    if (!orderTrackingId || !merchantReference) throw new AppError('Invalid Pesapal notification', 400, 'INVALID_PAYMENT_NOTIFICATION');
    const payment = await prisma.payment.findFirst({
      where: { transactionRef: merchantReference, provider: 'PESAPAL', providerRef: orderTrackingId },
    });
    if (!payment) throw new NotFoundError('Payment');
    if (payment.status === 'COMPLETED') return payment;

    const status = await pesapalService.getTransactionStatus(orderTrackingId);
    const description = String(status.payment_status_description || status.status || '').toUpperCase();
    const statusCode = Number(status.status_code);
    const isComplete = description === 'COMPLETED' && statusCode === 1;
    const amountMatches = Math.round(Number(status.amount) * 100) === payment.amount;
    const currencyMatches = String(status.currency || '').toUpperCase() === payment.currency;
    const referenceMatches = status.merchant_reference === payment.transactionRef;

    if (isComplete && amountMatches && currencyMatches && referenceMatches) {
      await this.completePayment(payment.id);
    } else if (isComplete) {
      throw new AppError('Card provider payment details do not match this order.', 400, 'CARD_PAYMENT_MISMATCH');
    } else if (['FAILED', 'INVALID', 'REVERSED', 'CANCELLED'].includes(description) || [0, 2, 3].includes(statusCode)) {
      await prisma.payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } });
    }
    return prisma.payment.findUnique({ where: { id: payment.id } });
  },

  async getCardPaymentStatus(transactionRef) {
    const payment = await prisma.payment.findFirst({ where: { transactionRef, provider: 'PESAPAL' } });
    if (!payment) throw new NotFoundError('Payment');
    if (payment.status === 'PENDING' && payment.providerRef) {
      await this.verifyPesapalPayment(payment.providerRef, payment.transactionRef);
      return prisma.payment.findUnique({ where: { id: payment.id }, select: { transactionRef: true, status: true } });
    }
    return { transactionRef: payment.transactionRef, status: payment.status };
  },

  async completePayment(paymentId) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { event: true, tenant: true },
    });

    if (!payment || payment.status === 'COMPLETED') return;

    const { eventId, quantity, buyerName, buyerEmail, buyerPhone } = payment.metadata;
    const event = payment.event || await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundError('Event');
    const selectedTickets = payment.metadata.tickets || [{
      ticketTypeId: 'regular',
      quantity,
      unitPrice: Math.round(payment.netAmount / quantity),
    }];

    const tickets = [];
    for (const selected of selectedTickets) {
      for (let index = 0; index < selected.quantity; index += 1) {
        const ticketId = uuidv4();
        const { qrData, qrBase64 } = await generateSecureQrCode(ticketId, buyerEmail);
        tickets.push({
          id: ticketId,
          tenantId: payment.tenantId,
          eventId,
          paymentId: payment.id,
          buyerName,
          buyerEmail,
          buyerPhone: payment.phoneNumber || buyerPhone || '',
          quantity: 1,
          unitPrice: selected.unitPrice,
          totalPrice: selected.unitPrice,
          ticketCode: qrData,
          qrCodeData: qrBase64,
          status: 'ACTIVE',
        });
      }
    }

    const completed = await prisma.$transaction(async (transaction) => {
      const claimed = await transaction.payment.updateMany({
        where: { id: paymentId, status: 'PENDING' },
        data: { status: 'PROCESSING' },
      });
      if (claimed.count === 0) return false;
      await transaction.ticket.createMany({ data: tickets });
      await transaction.event.update({ where: { id: eventId }, data: { soldTickets: { increment: quantity } } });
      await transaction.payment.update({ where: { id: paymentId }, data: { status: 'COMPLETED', paidAt: new Date() } });
      return true;
    });
    if (!completed) return;

    await Promise.all([cacheService.clear(`event:${eventId}`), cacheService.clear('admin:')]);

    tickets.forEach((ticket) => {
      sendTicketEmail({
        to: buyerEmail, name: buyerName, eventTitle: event.title,
        qrCodeBase64: ticket.qrCodeData, transactionRef: payment.transactionRef,
      });
      sendTicketSMS({
        to: ticket.buyerPhone, name: buyerName, eventTitle: event.title,
        transactionRef: payment.transactionRef,
      });
    });

    return tickets;
  },

  async getBuyers(tenantId, eventId) {
    return prisma.ticket.findMany({
      where: { tenantId, eventId },
      select: {
        buyerName: true, buyerEmail: true, buyerPhone: true,
        ticketCode: true, status: true, createdAt: true,
        payment: { select: { provider: true, transactionRef: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  },
};
