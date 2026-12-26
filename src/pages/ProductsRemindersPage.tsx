import React, { useState, useMemo, useEffect } from 'react';

import { useApp } from '../context/AppContext';

import {

  ProductSubscription,

  BillingFrequency,

  PaymentStatus,

  PaymentRecord,

} from '../types';

import {

  CalendarClock,

  Plus,

  Search,

  CreditCard,

  Edit2,

  Trash2,

  Pause,

  X,

  Phone,

  MessageSquare,

  Calendar,

} from 'lucide-react';

import { CustomDatePicker } from '../components/common/CustomDatePicker';

import { CustomSelect } from '../components/common/CustomSelect';

import { checkRenewalTrigger } from '../utils/renewalCalculator';

import { supabase } from '../lib/supabase';

import {

  getWhatsAppReminderConfig,

  saveWhatsAppReminderConfig,

  getWhatsAppRecipients,

  addWhatsAppRecipient,

  updateWhatsAppRecipient,

  deactivateWhatsAppRecipient,

  WhatsAppRecipient,

} from '../services/whatsappService';

export const ProductsRemindersPage: React.FC = () => {

  const {

    products,

    domains,

    simulatedDate,

    addProductSubscription,

    updateProductSubscription,

    deleteProductSubscription,

    recordPayment,

    showToast,

  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');

  // Modals state

  const [productModalOpen, setProductModalOpen] = useState(false);

  const [editingProduct, setEditingProduct] = useState<ProductSubscription | null>(null);

  const [viewingProduct, setViewingProduct] = useState<ProductSubscription | null>(null);

  const [paymentModalOpen, setPaymentModalOpen] = useState<{ isOpen: boolean; product?: ProductSubscription }>({ isOpen: false });

  const [savedWhatsAppRecipients, setSavedWhatsAppRecipients] = useState<WhatsAppRecipient[]>([]);

  const [whatsAppLoading, setWhatsAppLoading] = useState(false);

  const [whatsAppSaving, setWhatsAppSaving] = useState(false);

  const [whatsAppTestSending, setWhatsAppTestSending] = useState(false);

  // Payment Recording Form

  const [payForm, setPayForm] = useState({

    amountReceived: 0,

    paymentDate: simulatedDate || '2026-11-10',

    paymentMethod: 'UPI' as PaymentRecord['paymentMethod'],

    transactionReference: '',

    notes: '',

  });

  // Product Form State

  const [prodForm, setProdForm] = useState<{

    name: string;

    description: string;

    websiteUrl: string;

    associatedDomainId: string;

    hostingProvider: string;

    status: ProductSubscription['status'];

    subscriptionAmount: number;

    currency: string;

    subscriptionType: ProductSubscription['subscriptionType'];

    subscriptionStartDate: string;

    firstSubscriptionDate: string;

    renewalDate: string;

    renewalDay: number;

    billingFrequency: BillingFrequency;

    customerName: string;

    customerCompany: string;

    customerContact: string;

    customerEmail: string;

    customerPhone: string;

    customerWhatsapp: string;

    reminderTime: string;

    advanceDays: number[];

    whatsappReminderTitle: string;

    whatsappReminderDescription: string;

    whatsappReminderTime: string;

    whatsappTimezone: string;

    enableWhatsAppReminder: boolean;

    whatsappRecipients: { phoneNumber: string; consentGiven: boolean }[];

    paymentStatus: PaymentStatus;

  }>({

    name: '',

    description: '',

    websiteUrl: '',

    associatedDomainId: '',

    hostingProvider: 'Netlify',

    status: 'active',

    subscriptionAmount: 2000,

    currency: 'INR',

    subscriptionType: 'Recurring',

    subscriptionStartDate: simulatedDate || '2026-11-14',

    firstSubscriptionDate: simulatedDate || '2026-11-14',

    renewalDate: '2026-11-14',

    renewalDay: 14,

    billingFrequency: 'Monthly',

    customerName: '',

    customerCompany: '',

    customerContact: '',

    customerEmail: '',

    customerPhone: '',

    customerWhatsapp: '',

    reminderTime: '09:00',

    advanceDays: [7, 3, 1, 0],

    whatsappReminderTitle: 'Subscription renewal reminder',

    whatsappReminderDescription: '',

    whatsappReminderTime: '09:00',

    whatsappTimezone: 'Asia/Kolkata',

    enableWhatsAppReminder: false,

    whatsappRecipients: [{ phoneNumber: '', consentGiven: false }],

    paymentStatus: 'Pending',

  });

  // Filtered Products

  const filteredProducts = useMemo(() => {

    return products.filter((p) => {

      const matchSearch =

        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||

        p.customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||

        (p.associatedDomainName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||

        p.customer.email.toLowerCase().includes(searchTerm.toLowerCase());

      return matchSearch;

    });

  }, [products, searchTerm]);

  // Load the dedicated WhatsApp configuration when an existing subscription is edited.

  useEffect(() => {

    let cancelled = false;

    const loadWhatsAppSettings = async () => {

      if (!productModalOpen || !editingProduct) {

        if (!editingProduct) setSavedWhatsAppRecipients([]);

        return;

      }

      setWhatsAppLoading(true);

      try {

        const config = await getWhatsAppReminderConfig(editingProduct.id);

        if (cancelled) return;

        if (!config) {

          setSavedWhatsAppRecipients([]);

          return;

        }

        const recipients = await getWhatsAppRecipients(config.id);

        if (cancelled) return;

        setSavedWhatsAppRecipients(recipients);

        setProdForm((prev) => ({

          ...prev,

          whatsappReminderTitle: config.reminder_title,

          whatsappReminderDescription: config.reminder_description,

          whatsappReminderTime: String(config.reminder_time || '09:00').slice(0, 5),

          whatsappTimezone: config.timezone || 'Asia/Kolkata',

          enableWhatsAppReminder: config.enabled,

          whatsappRecipients: (() => {

            const activeRecipients = recipients

              .filter((recipient) => recipient.active)

              .sort((a, b) => a.recipient_slot - b.recipient_slot)

              .map((recipient) => ({

                phoneNumber: recipient.phone_number,

                consentGiven: recipient.consent_given,

              }));

            return activeRecipients.length ? activeRecipients : [{ phoneNumber: '', consentGiven: false }];

          })(),

        }));

      } catch (error) {

        if (!cancelled) {

          showToast(`Could not load WhatsApp settings: ${error instanceof Error ? error.message : 'Unknown error'}`, 'error');

        }

      } finally {

        if (!cancelled) setWhatsAppLoading(false);

      }

    };

    void loadWhatsAppSettings();

    return () => { cancelled = true; };

  }, [productModalOpen, editingProduct, showToast]);

  // Open Add Product Modal

  const openAddProductModal = () => {

    setEditingProduct(null);

    setProdForm({

      name: '',

      description: '',

      websiteUrl: '',

      associatedDomainId: domains[0]?.id || '',

      hostingProvider: 'Netlify',

      status: 'active',

      subscriptionAmount: 2000,

      currency: 'INR',

      subscriptionType: 'Recurring',

      subscriptionStartDate: simulatedDate || '2026-11-14',

      firstSubscriptionDate: simulatedDate || '2026-11-14',

      renewalDate: '2026-11-14',

      renewalDay: 14,

      billingFrequency: 'Monthly',

      customerName: '',

      customerCompany: '',

      customerContact: '',

      customerEmail: '',

      customerPhone: '',

      customerWhatsapp: '',

      reminderTime: '09:00',

      advanceDays: [7, 3, 1, 0],

      whatsappReminderTitle: 'Subscription renewal reminder',

      whatsappReminderDescription: '',

      whatsappReminderTime: '09:00',

      whatsappTimezone: 'Asia/Kolkata',

      enableWhatsAppReminder: false,

      whatsappRecipients: [{ phoneNumber: '', consentGiven: false }],

      paymentStatus: 'Pending',

    });

    setProductModalOpen(true);

  };

  // Open Edit Product Modal

  const openEditProductModal = (prod: ProductSubscription) => {

    setEditingProduct(prod);

    setProdForm({

      name: prod.name,

      description: prod.description || '',

      websiteUrl: prod.websiteUrl || '',

      associatedDomainId: prod.associatedDomainId || '',

      hostingProvider: prod.hostingProvider || 'Netlify',

      status: prod.status,

      subscriptionAmount: prod.subscriptionAmount,

      currency: prod.currency || 'INR',

      subscriptionType: prod.subscriptionType,

      subscriptionStartDate: prod.subscriptionStartDate,

      firstSubscriptionDate: prod.firstSubscriptionDate || prod.subscriptionStartDate,

      renewalDate: prod.renewalDate,

      renewalDay: prod.renewalDay,

      billingFrequency: prod.billingFrequency,

      customerName: prod.customer.name,

      customerCompany: prod.customer.companyName || '',

      customerContact: prod.customer.contactPerson || '',

      customerEmail: prod.customer.email,

      customerPhone: prod.customer.phone || '',

      customerWhatsapp: prod.customer.whatsapp || '',

      reminderTime: prod.renewalTime || prod.reminderConfig?.reminderTime || '09:00',

      advanceDays: prod.reminderConfig?.advanceDays || [7, 3, 1, 0],

      whatsappReminderTitle: 'Subscription renewal reminder',

      whatsappReminderDescription: '',

      whatsappReminderTime: '09:00',

      whatsappTimezone: 'Asia/Kolkata',

      enableWhatsAppReminder: false,

      whatsappRecipients: [{ phoneNumber: prod.customer.whatsapp || '', consentGiven: false }],

      paymentStatus: prod.paymentStatus,

    });

    setProductModalOpen(true);

  };

  // Send the hello_world test template to a saved, opted-in recipient for this subscription.

  const handleWhatsAppTest = async () => {

    if (whatsAppTestSending) return;

    if (!editingProduct) {

      showToast('Save the subscription and WhatsApp recipient first, then reopen it to send a test.', 'error');

      return;

    }

    const selectedRecipient = savedWhatsAppRecipients.find((saved) =>

      saved.active &&

      saved.consent_given &&

      prodForm.whatsappRecipients.some((entered) =>

        entered.phoneNumber.trim() === saved.phone_number && entered.consentGiven

      )

    );

    if (!selectedRecipient) {

      showToast('No saved, active, opted-in recipient matches this form. Save the WhatsApp settings first.', 'error');

      return;

    }

    setWhatsAppTestSending(true);

    try {

      const { data, error } = await supabase.functions.invoke('whatsapp-send-recipient-test', {

        body: {

          subscription_id: editingProduct.id,

          recipient_id: selectedRecipient.id,

        },

      });

      if (error) {

        let detail = error.message || 'WhatsApp test request failed.';

        const context = (error as { context?: unknown }).context;

        if (context instanceof Response) {

          try {

            const body = await context.clone().json();

            detail = body?.error || body?.message || detail;

          } catch {

            // Keep the SDK error message when the response is not JSON.

          }

        }

        throw new Error(detail);

      }

      if (!data?.success) {

        throw new Error(data?.error || 'The WhatsApp test was not accepted.');

      }

      showToast(

        `Meta accepted the test message for ${selectedRecipient.phone_number}. Message ID: ${data.message_id || 'not returned'}.`,

        'success'

      );

    } catch (error) {

      showToast(

        `WhatsApp test failed: ${error instanceof Error ? error.message : 'Unknown error'}`,

        'error'

      );

    } finally {

      setWhatsAppTestSending(false);

    }

  };

  // Save subscription first, then persist its separate WhatsApp configuration.

  const handleSaveProduct = async (e: React.FormEvent) => {

    e.preventDefault();

    if (!prodForm.name.trim() || !prodForm.customerName.trim() || !prodForm.customerEmail.trim()) {

      showToast('Please fill out product name, customer name and email.', 'error');

      return;

    }

    const recipientsToSave = prodForm.whatsappRecipients

      .map((recipient) => ({ ...recipient, phoneNumber: recipient.phoneNumber.trim() }))

      .filter((recipient) => recipient.phoneNumber.length > 0);

    if (prodForm.enableWhatsAppReminder) {

      if (!prodForm.whatsappReminderTitle.trim() || !prodForm.whatsappReminderDescription.trim()) {

        showToast('Reminder title and description are required when WhatsApp reminders are enabled.', 'error');

        return;

      }

      if (recipientsToSave.length === 0) {

        showToast('Add at least one WhatsApp recipient.', 'error');

        return;

      }

      if (recipientsToSave.some((recipient) => !/^\+[1-9][0-9]{7,14}$/.test(recipient.phoneNumber))) {

        showToast('Enter every WhatsApp number in international E.164 format, e.g. +919876543210.', 'error');

        return;

      }

      if (recipientsToSave.some((recipient) => !recipient.consentGiven)) {

        showToast('Explicit opt-in consent is required for every WhatsApp recipient.', 'error');

        return;

      }

      if (new Set(recipientsToSave.map((recipient) => recipient.phoneNumber)).size !== recipientsToSave.length) {

        showToast('The same WhatsApp number cannot be added more than once.', 'error');

        return;

      }

    }

    // Do not change a recipient's phone number in-place: message history references its recipient ID.

    // The current schema also permanently reserves each slot, including inactive rows.

    if (editingProduct && prodForm.enableWhatsAppReminder) {

      // A number already in the history keeps its original slot. New numbers need a never-used slot.

      const usedSlots = new Set(savedWhatsAppRecipients.map((recipient) => recipient.recipient_slot));

      let freeSlots = [1, 2, 3, 4, 5].filter((slot) => !usedSlots.has(slot));

      for (const desired of recipientsToSave) {

        const existingForNumber = savedWhatsAppRecipients.find(

          (recipient) => recipient.phone_number === desired.phoneNumber

        );

        if (!existingForNumber) {

          if (freeSlots.length === 0) {

            showToast(

              'All five recipient slots have historical records. The current database schema cannot safely replace a number without an additive history/slot migration. No changes were saved.',

              'error'

            );

            return;

          }

          freeSlots = freeSlots.slice(1);

        }

      }

      // Avoid accidentally losing recipients due to an unfinished load.

      if (whatsAppLoading) {

        showToast('WhatsApp settings are still loading. Please wait and save again.', 'error');

        return;

      }

    }

    const domainObj = domains.find((d) => d.id === prodForm.associatedDomainId);

    const subscriptionData: Omit<ProductSubscription, 'id' | 'createdAt'> = {

      name: prodForm.name,

      description: prodForm.description,

      websiteUrl: prodForm.websiteUrl,

      associatedDomainId: prodForm.associatedDomainId || undefined,

      associatedDomainName: domainObj ? domainObj.domainName : undefined,

      hostingProvider: prodForm.hostingProvider,

      status: prodForm.status,

      subscriptionAmount: Number(prodForm.subscriptionAmount),

      currency: prodForm.currency,

      subscriptionType: prodForm.subscriptionType,

      subscriptionStartDate: prodForm.subscriptionStartDate,

      firstSubscriptionDate: prodForm.firstSubscriptionDate,

      renewalDate: prodForm.renewalDate,

      renewalTime: prodForm.reminderTime,

      renewalDay: Number(prodForm.renewalDay),

      billingFrequency: prodForm.billingFrequency,

      customer: {

        name: prodForm.customerName,

        companyName: prodForm.customerCompany,

        contactPerson: prodForm.customerContact,

        email: prodForm.customerEmail,

        phone: prodForm.customerPhone,

        whatsapp: prodForm.customerWhatsapp,

      },

      // Keep legacy email reminders disabled; the WhatsApp configuration is stored separately.

      reminderConfig: {

        enabled: false,

        recipientEmail: '',

        recipientEmails: [],

        reminderTime: prodForm.reminderTime,

        advanceDays: prodForm.advanceDays,

        notes: '',

      },

      paymentStatus: prodForm.paymentStatus,

      paymentHistory: editingProduct?.paymentHistory || [],

    };

    setWhatsAppSaving(true);

    let subscriptionSaved = false;

    try {

      const subscriptionId = editingProduct

        ? editingProduct.id

        : addProductSubscription(subscriptionData);

      if (editingProduct) {

        updateProductSubscription(editingProduct.id, subscriptionData);

      }

      subscriptionSaved = true;

      const config = await saveWhatsAppReminderConfig({

        subscription_id: subscriptionId,

        reminder_title: prodForm.whatsappReminderTitle.trim() || 'Subscription renewal reminder',

        reminder_description: prodForm.whatsappReminderDescription.trim(),

        // Legacy schema fields; actual WhatsApp timing comes from the subscription renewal date.

        frequency:
          prodForm.billingFrequency === 'Weekly'
            ? 'weekly'
            : prodForm.billingFrequency === 'Yearly'
              ? 'yearly'
              : 'monthly',

        weekday: null,

        month_day: null,

        month_number: null,

        year_day: null,

        reminder_time: prodForm.whatsappReminderTime,

        timezone: prodForm.whatsappTimezone.trim() || 'Asia/Kolkata',

        enabled: prodForm.enableWhatsAppReminder,

        last_scheduled_at: null,

        next_scheduled_at: null,

        last_sent_at: null,

      });

      if (prodForm.enableWhatsAppReminder) {

        const existingRows = savedWhatsAppRecipients;

        const desiredNumbers = new Set(recipientsToSave.map((recipient) => recipient.phoneNumber));

        // Deactivate removed recipients; retain their rows for message-history attribution.

        for (const existing of existingRows) {

          if (existing.active && !desiredNumbers.has(existing.phone_number)) {

            await deactivateWhatsAppRecipient(existing.id);

          }

        }

        const occupiedSlots = new Set(existingRows.map((recipient) => recipient.recipient_slot));

        for (const desired of recipientsToSave) {

          const existing = existingRows.find((recipient) => recipient.phone_number === desired.phoneNumber);

          if (existing) {

            await updateWhatsAppRecipient(existing.id, {

              consent_given: true,

              consent_at: existing.consent_at || new Date().toISOString(),

              active: true,

              opted_out_at: null,

            });

          } else {

            const slot = [1, 2, 3, 4, 5].find((candidate) => !occupiedSlots.has(candidate));

            if (!slot) throw new Error('No unused recipient slot remains. Existing recipient history was preserved.');

            await addWhatsAppRecipient({

              config_id: config.id,

              recipient_slot: slot,

              phone_number: desired.phoneNumber,

              consent_given: true,

              consent_at: new Date().toISOString(),

              verified: false,

              active: true,

              opted_out_at: null,

            });

            occupiedSlots.add(slot);

          }

        }

      }

      const refreshedRecipients = await getWhatsAppRecipients(config.id);

      setSavedWhatsAppRecipients(refreshedRecipients);

      showToast('Subscription and WhatsApp settings saved. Message delivery and automatic scheduling are not enabled by this save action.', 'success');

      setProductModalOpen(false);

    } catch (error) {

      showToast(

        `${subscriptionSaved ? 'Subscription was saved, but WhatsApp settings could not be fully saved' : 'Subscription could not be saved'}: ${error instanceof Error ? error.message : 'Unknown error'}`,

        'error'

      );

      // Prevent a retry from accidentally creating a duplicate subscription after a WhatsApp-only failure.

      if (subscriptionSaved) setProductModalOpen(false);

    } finally {

      setWhatsAppSaving(false);

    }

  };

  // Handle Record Payment Submit

  const handlePaymentSubmit = (e: React.FormEvent) => {

    e.preventDefault();

    if (!paymentModalOpen.product) return;

    recordPayment(paymentModalOpen.product.id, {

      amountReceived: Number(payForm.amountReceived),

      paymentDate: payForm.paymentDate,

      paymentMethod: payForm.paymentMethod,

      transactionReference: payForm.transactionReference,

      notes: payForm.notes,

    });

    setPaymentModalOpen({ isOpen: false });

  };

  return (

    <div className="space-y-6">

      {/* Page Header */}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-dudex-border dark:border-[#3D2D24]">

        <div>

          <h1 className="text-2xl sm:text-3xl font-bold text-dudex-primary dark:text-[#EDE3D9] tracking-tight">

            Products & Reminders

          </h1>

          <p className="text-xs sm:text-sm text-dudex-muted dark:text-[#BAA79B] mt-1">

            Manage customer subscriptions, renewal calculations and WhatsApp reminder settings.

          </p>

        </div>

        <div className="flex items-center gap-3">

          <button

            onClick={openAddProductModal}

            className="btn-primary text-xs sm:text-sm py-2 px-4 shadow-sm"

          >

            <Plus className="w-4 h-4" />

            <span>+ Add Product Subscription</span>

          </button>

        </div>

      </div>

      {/* Search and Products Counter Bar */}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">

        <div className="flex items-center gap-2">

          <span className="text-xs font-bold text-[#5B3828] dark:text-[#F4ECE4] bg-[#EDE3D9] dark:bg-[#2C1F18] px-3.5 py-2 rounded-xl border border-dudex-border dark:border-[#4A382E] flex items-center gap-2 shadow-xs transition-colors">

            <CreditCard className="w-4 h-4 text-[#8B6046] dark:text-[#D4A373]" />

            <span>Active Subscriptions: <strong className="text-[#3A1E12] dark:text-white font-extrabold">{products.length}</strong></span>

          </span>

        </div>

        {/* Search */}

        <div className="relative w-full sm:w-80">

          <Search className="w-4 h-4 text-dudex-muted dark:text-[#BAA79B] absolute left-3 top-1/2 -translate-y-1/2" />

          <input

            type="text"

            placeholder="Search subscriptions or clients..."

            value={searchTerm}

            onChange={(e) => setSearchTerm(e.target.value)}

            className="w-full pl-9 pr-4 py-2 text-xs bg-white dark:bg-[#1C130E] text-dudex-text dark:text-[#EDE3D9] rounded-lg border border-dudex-border dark:border-[#4A382E] focus:outline-none focus:border-dudex-secondary placeholder:text-dudex-muted/70"

          />

        </div>

      </div>

      {/* PRODUCTS & SUBSCRIPTIONS LISTING */}

      <div className="space-y-4">

          {filteredProducts.length === 0 ? (

            <div className="bg-white rounded-xl border border-dudex-border p-12 text-center">

              <CreditCard className="w-12 h-12 text-dudex-muted mx-auto mb-3 opacity-40" />

              <h3 className="font-semibold text-dudex-primary text-base">No subscriptions found</h3>

              <p className="text-xs text-dudex-muted mt-1 max-w-sm mx-auto mb-4">

                Add your customer products to track recurring monthly renewals and collect payments.

              </p>

              <button onClick={openAddProductModal} className="btn-primary text-xs py-2 px-4">

                <Plus className="w-4 h-4" /> Add First Subscription

              </button>

            </div>

          ) : (

            <div className="card-dudex overflow-hidden">

              <div className="overflow-x-auto">

                <table className="w-full text-left border-collapse text-xs">

                  <thead>

                    <tr className="bg-dudex-bg border-b border-dudex-border text-dudex-primary font-bold">

                      <th className="py-3.5 px-4">Product Name</th>

                      <th className="py-3.5 px-4">Associated Domain</th>

                      <th className="py-3.5 px-4">Customer Details</th>

                      <th className="py-3.5 px-4">Amount / Frequency</th>

                      <th className="py-3.5 px-4">Next Renewal Date</th>

                      <th className="py-3.5 px-4">Reminder Status</th>

                      <th className="py-3.5 px-4">Payment Status</th>

                      <th className="py-3.5 px-4 text-right">Actions</th>

                    </tr>

                  </thead>

                  <tbody className="divide-y divide-dudex-beige">

                    {filteredProducts.map((p) => (

                      <tr key={p.id} className="hover:bg-dudex-bg/40 transition-colors">

                        <td className="py-3.5 px-4 font-semibold text-dudex-primary">

                          <button

                            onClick={() => setViewingProduct(p)}

                            className="hover:underline text-left block"

                          >

                            {p.name}

                          </button>

                          <span className="text-[10px] text-dudex-muted block font-normal">

                            Plan: {p.subscriptionType}

                          </span>

                        </td>

                        <td className="py-3.5 px-4 font-mono text-dudex-secondary">

                          {p.associatedDomainName || 'Not linked'}

                        </td>

                        <td className="py-3.5 px-4">

                          <div className="font-medium text-dudex-text">{p.customer.name}</div>

                          <div className="text-[11px] text-dudex-muted">{p.customer.email}</div>

                        </td>

                        <td className="py-3.5 px-4 font-bold text-dudex-primary">

                          ₹{p.subscriptionAmount.toLocaleString()}

                          <span className="text-[10px] font-normal text-dudex-muted block">

                            {p.billingFrequency} (Day {p.renewalDay})

                          </span>

                        </td>

                        <td className="py-3.5 px-4 font-medium text-dudex-text">

                          <span className="inline-flex items-center gap-1">

                            <Calendar className="w-3.5 h-3.5 text-dudex-secondary" />

                            {p.renewalDate}

                          </span>

                          <span className="text-[10px] text-dudex-muted block font-mono">

                            {p.renewalTime || p.reminderConfig?.reminderTime || '09:00'} IST

                          </span>

                        </td>

                        <td className="py-3.5 px-4">

                          <span

                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${

                              p.reminderConfig?.enabled

                                ? 'bg-emerald-100 text-emerald-800'

                                : 'bg-gray-100 text-gray-600'

                            }`}

                          >

                            {p.reminderConfig?.enabled ? 'Legacy Alert' : 'WhatsApp setup pending'}

                          </span>

                        </td>

                        <td className="py-3.5 px-4">

                          <span

                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${

                              p.paymentStatus === 'Paid'

                                ? 'bg-emerald-100 text-emerald-800'

                                : p.paymentStatus === 'Payment Requested'

                                ? 'bg-blue-100 text-blue-800'

                                : p.paymentStatus === 'Overdue'

                                ? 'bg-red-100 text-red-800'

                                : 'bg-amber-100 text-amber-800'

                            }`}

                          >

                            {p.paymentStatus}

                          </span>

                        </td>

                        <td className="py-3.5 px-4 text-right">

                          <div className="flex items-center justify-end gap-1">

                            {p.paymentStatus !== 'Paid' && (

                              <button

                                onClick={() => {

                                  setPaymentModalOpen({ isOpen: true, product: p });

                                  setPayForm({

                                    amountReceived: p.subscriptionAmount,

                                    paymentDate: simulatedDate || '2026-11-10',

                                    paymentMethod: 'UPI',

                                    transactionReference: '',

                                    notes: 'Monthly renewal fee',

                                  });

                                }}

                                className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-medium"

                                title="Record payment & advance renewal cycle"

                              >

                                Mark Paid

                              </button>

                            )}

                            <button

                              onClick={() => openEditProductModal(p)}

                              className="p-1.5 text-gray-400 hover:text-dudex-primary rounded"

                              title="Edit"

                            >

                              <Edit2 className="w-3.5 h-3.5" />

                            </button>

                            <button

                              onClick={() => deleteProductSubscription(p.id)}

                              className="p-1.5 text-gray-400 hover:text-red-600 rounded"

                              title="Delete"

                            >

                              <Trash2 className="w-3.5 h-3.5" />

                            </button>

                          </div>

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            </div>

          )}

        </div>

      {/* ============================================================== */}

      {/* MODAL 1: ADD / EDIT PRODUCT SUBSCRIPTION                       */}

      {/* ============================================================== */}

      {productModalOpen && (

        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">

          <form

            onSubmit={handleSaveProduct}

            className="bg-white rounded-xl max-w-2xl w-full p-6 shadow-elevated border border-dudex-border max-h-[90vh] overflow-y-auto space-y-5 text-xs"

          >

            <div className="flex items-center justify-between pb-3 border-b border-dudex-border">

              <h3 className="font-bold text-base text-dudex-primary">

                {editingProduct ? 'Edit Product Subscription' : 'Add New Product Subscription'}

              </h3>

              <button type="button" onClick={() => setProductModalOpen(false)}>

                <X className="w-5 h-5 text-gray-400" />

              </button>

            </div>

            {/* Subsection A: Product Details */}

            <div className="space-y-3">

              <span className="font-bold text-xs uppercase tracking-wider text-dudex-primary block">

                A. Product Details

              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                <div>

                  <label className="font-semibold block mb-1">Product Name *</label>

                  <input

                    type="text"

                    placeholder="e.g. Website Management System"

                    value={prodForm.name}

                    onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}

                    className="input-dudex w-full"

                    required

                  />

                </div>

                <div>

                  <label className="font-semibold block mb-1">Associated Domain</label>

                  <CustomSelect

                    value={prodForm.associatedDomainId}

                    onChange={(val) => setProdForm({ ...prodForm, associatedDomainId: val })}

                    options={[

                      { value: '', label: '-- Select Domain --' },

                      ...domains.map((d) => ({

                        value: d.id,

                        label: `${d.projectName} (${d.domainName})`,

                      })),

                    ]}

                    placeholder="-- Select Domain --"

                  />

                </div>

                <div>

                  <label className="font-semibold block mb-1">Hosting Provider</label>

                  <input

                    type="text"

                    placeholder="Netlify, Cloudflare, etc."

                    value={prodForm.hostingProvider}

                    onChange={(e) => setProdForm({ ...prodForm, hostingProvider: e.target.value })}

                    className="input-dudex w-full"

                  />

                </div>

                <div>

                  <label className="font-semibold block mb-1">Product Website URL</label>

                  <input

                    type="url"

                    placeholder="https\://..."

                    value={prodForm.websiteUrl}

                    onChange={(e) => setProdForm({ ...prodForm, websiteUrl: e.target.value })}

                    className="input-dudex w-full font-mono"

                  />

                </div>

              </div>

            </div>

            {/* Subsection B: Subscription & Renewal Details */}

            <div className="space-y-3 pt-3 border-t border-dudex-border/60">

              <span className="font-bold text-xs uppercase tracking-wider text-dudex-primary block">

                B. Subscription & Renewal Calculation

              </span>

              {/* Row 1: Amount, Billing Frequency, Preserved Renewal Day */}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">

                <div>

                  <label className="font-semibold block mb-1">Subscription Amount *</label>

                  <div className="flex gap-2">

                    <span className="px-2.5 py-1.5 bg-dudex-bg rounded border border-dudex-border font-bold">

                      ₹

                    </span>

                    <input

                      type="number"

                      value={prodForm.subscriptionAmount}

                      onChange={(e) => setProdForm({ ...prodForm, subscriptionAmount: Number(e.target.value) })}

                      className="input-dudex flex-1 font-bold"

                      required

                    />

                  </div>

                </div>

                <div>

                  <label className="font-semibold block mb-1">Billing Frequency</label>

                  <CustomSelect

                    value={prodForm.billingFrequency}

                    onChange={(val) => setProdForm({ ...prodForm, billingFrequency: val as any })}

                    options={[

                      { value: 'Weekly', label: 'Weekly' },

                      { value: 'Monthly', label: 'Monthly' },

                      { value: 'Yearly', label: 'Yearly' },

                    ]}

                  />

                </div>

                <div>

                  <label className="font-semibold block mb-1">Preserved Renewal Day (1-31)</label>

                  <input

                    type="number"

                    min="1"

                    max="31"

                    value={prodForm.renewalDay}

                    onChange={(e) => setProdForm({ ...prodForm, renewalDay: Number(e.target.value) })}

                    className="input-dudex w-full font-mono font-bold"

                  />

                </div>

              </div>

              {/* Row 2: Next Renewal Date, Reminder Time, Initial Start Date, Payment Status */}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">

                <div>

                  <label className="font-semibold block mb-1">Next Renewal Date *</label>

                  <CustomDatePicker

                    value={prodForm.renewalDate}

                    onChange={(val) => setProdForm({ ...prodForm, renewalDate: val })}

                    placeholder="Select renewal date"

                  />

                </div>

                <div>

                  <label className="font-semibold block mb-1">Renewal Time (IST) *</label>

                  <input

                    type="time"

                    value={prodForm.reminderTime}

                    onChange={(e) => setProdForm({ ...prodForm, reminderTime: e.target.value })}

                    className="input-dudex w-full font-mono font-bold text-xs"

                    required

                  />

                </div>

                <div>

                  <label className="font-semibold block mb-1">Initial Start Date</label>

                  <CustomDatePicker

                    value={prodForm.subscriptionStartDate}

                    onChange={(val) => setProdForm({ ...prodForm, subscriptionStartDate: val })}

                    placeholder="Select start date"

                  />

                </div>

                <div>

                  <label className="font-semibold block mb-1">Payment Status</label>

                  <CustomSelect

                    value={prodForm.paymentStatus}

                    onChange={(val) => setProdForm({ ...prodForm, paymentStatus: val as any })}

                    options={[

                      { value: 'Pending', label: 'Pending' },

                      { value: 'Payment Requested', label: 'Payment Requested' },

                      { value: 'Paid', label: 'Paid' },

                      { value: 'Overdue', label: 'Overdue' },

                    ]}

                  />

                </div>

              </div>

            </div>

            {/* Subsection C: Customer Details */}

            <div className="space-y-3 pt-3 border-t border-dudex-border/60">

              <span className="font-bold text-xs uppercase tracking-wider text-dudex-primary block">

                C. Customer Details

              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                <div>

                  <label className="font-semibold block mb-1">Customer / Client Name *</label>

                  <input

                    type="text"

                    placeholder="Customer A"

                    value={prodForm.customerName}

                    onChange={(e) => setProdForm({ ...prodForm, customerName: e.target.value })}

                    className="input-dudex w-full"

                    required

                  />

                </div>

                <div>

                  <label className="font-semibold block mb-1">Company / Organization</label>

                  <input

                    type="text"

                    placeholder="Client Company Ltd"

                    value={prodForm.customerCompany}

                    onChange={(e) => setProdForm({ ...prodForm, customerCompany: e.target.value })}

                    className="input-dudex w-full"

                  />

                </div>

                <div>

                  <label className="font-semibold block mb-1">Customer Email *</label>

                  <input

                    type="email"

                    placeholder="customer@domain.com"

                    value={prodForm.customerEmail}

                    onChange={(e) => setProdForm({ ...prodForm, customerEmail: e.target.value })}

                    className="input-dudex w-full"

                    required

                  />

                </div>

                <div>

                  <label className="font-semibold block mb-1">Customer Phone / WhatsApp</label>

                  <input

                    type="tel"

                    placeholder="+91 98400 12345"

                    value={prodForm.customerPhone}

                    onChange={(e) => setProdForm({ ...prodForm, customerPhone: e.target.value })}

                    className="input-dudex w-full"

                  />

                </div>

              </div>

            </div>

            {/* Subsection D: WhatsApp Reminder Configuration */}

            <div className="bg-dudex-bg/60 p-4 rounded-xl border border-dudex-border space-y-4">

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-dudex-border/60">

                <div>

                  <span className="font-bold text-xs uppercase tracking-wider text-dudex-primary block">

                    D. WhatsApp Reminder Configuration

                  </span>

                  <p className="text-[11px] text-dudex-muted mt-0.5">

                    Send two WhatsApp reminders automatically: one 7 days before the renewal date and another on the renewal date, both at the configured time. Add up to five opted-in recipients.

                  </p>

                </div>

                <label className="flex items-center gap-2 font-semibold text-xs text-dudex-text">

                  <input

                    type="checkbox"

                    checked={prodForm.enableWhatsAppReminder}

                    onChange={(e) => setProdForm({ ...prodForm, enableWhatsAppReminder: e.target.checked })}

                    className="w-4 h-4 rounded text-dudex-primary"

                  />

                  Enable WhatsApp Reminder

                </label>

              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                <div>

                  <label className="font-semibold block mb-1">Reminder Title *</label>

                  <input

                    type="text"

                    value={prodForm.whatsappReminderTitle}

                    onChange={(e) => setProdForm({ ...prodForm, whatsappReminderTitle: e.target.value })}

                    className="input-dudex w-full"

                    placeholder="Subscription renewal reminder"

                    disabled={!prodForm.enableWhatsAppReminder}

                  />

                </div>

              </div>

              <div>

                <label className="font-semibold block mb-1">Reminder Description *</label>

                <textarea

                  value={prodForm.whatsappReminderDescription}

                  onChange={(e) => setProdForm({ ...prodForm, whatsappReminderDescription: e.target.value })}

                  className="input-dudex w-full min-h-20"

                  placeholder="Write the reminder message details..."

                  disabled={!prodForm.enableWhatsAppReminder}

                />

              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                <div>

                  <label className="font-semibold block mb-1">WhatsApp Reminder Time</label>

                  <input

                    type="time"

                    value={prodForm.whatsappReminderTime}

                    onChange={(e) => setProdForm({ ...prodForm, whatsappReminderTime: e.target.value })}

                    className="input-dudex w-full"

                    disabled={!prodForm.enableWhatsAppReminder}

                  />

                </div>

                <div>

                  <label className="font-semibold block mb-1">Timezone</label>

                  <input

                    type="text"

                    value={prodForm.whatsappTimezone}

                    onChange={(e) => setProdForm({ ...prodForm, whatsappTimezone: e.target.value })}

                    className="input-dudex w-full"

                    disabled={!prodForm.enableWhatsAppReminder}

                  />

                </div>

              </div>

              <p className="text-[11px] text-dudex-muted">

                Schedule: automatically 7 calendar days before the renewal date and again on the renewal date, at the configured time and timezone.

              </p>

              <div className="space-y-2">

                <div className="flex items-center justify-between">

                  <label className="font-semibold">WhatsApp Recipients (maximum 5)</label>

                  <button type="button" onClick={() => setProdForm((prev) => prev.whatsappRecipients.length < 5 ? { ...prev, whatsappRecipients: [...prev.whatsappRecipients, { phoneNumber: '', consentGiven: false }] } : prev)} disabled={!prodForm.enableWhatsAppReminder || prodForm.whatsappRecipients.length >= 5} className="text-xs font-semibold text-dudex-primary disabled:opacity-40">+ Add Recipient</button>

                </div>

                {prodForm.whatsappRecipients.map((recipient, index) => (

                  <div key={index} className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2 items-center">

                    <input type="tel" value={recipient.phoneNumber} onChange={(e) => setProdForm((prev) => ({ ...prev, whatsappRecipients: prev.whatsappRecipients.map((r, i) => i === index ? { ...r, phoneNumber: e.target.value } : r) }))} placeholder="+919876543210" className="input-dudex w-full font-mono" disabled={!prodForm.enableWhatsAppReminder} />

                    <label className="flex items-center gap-1 text-[11px] whitespace-nowrap"><input type="checkbox" checked={recipient.consentGiven} onChange={(e) => setProdForm((prev) => ({ ...prev, whatsappRecipients: prev.whatsappRecipients.map((r, i) => i === index ? { ...r, consentGiven: e.target.checked } : r) }))} disabled={!prodForm.enableWhatsAppReminder} /> Opt-in consent</label>

                    {prodForm.whatsappRecipients.length > 1 && <button type="button" onClick={() => setProdForm((prev) => ({ ...prev, whatsappRecipients: prev.whatsappRecipients.filter((_, i) => i !== index) }))} className="text-red-500 text-xs" disabled={!prodForm.enableWhatsAppReminder}>Remove</button>}

                  </div>

                ))}

                <p className="text-[10px] text-dudex-muted">Only message recipients who have explicitly agreed to receive WhatsApp messages. Enter numbers in international E.164 format.</p>

              </div>

              <div className="rounded-lg bg-white border border-dudex-border p-3 space-y-2">

                <p className="text-[11px] text-dudex-muted">

                  Test sends Meta's approved <strong>hello_world</strong> template to a saved, active, opted-in recipient for this subscription. Save the subscription and recipient first, then reopen it before testing.

                </p>

                <button

                  type="button"

                  onClick={() => void handleWhatsAppTest()}

                  disabled={whatsAppTestSending || whatsAppLoading || whatsAppSaving}

                  className="btn-secondary text-xs py-2 px-3 disabled:opacity-50"

                >

                  {whatsAppTestSending ? 'Sending test...' : 'Send Test to Saved Recipient'}

                </button>

              </div>

              <div className="rounded-lg bg-white border border-dudex-border p-3 text-[11px] text-dudex-muted">

                Saving settings does not send a message or start automatic scheduling. The test button sends only the hello_world test template to the saved recipient; scheduled reminders are not enabled by this action.

              </div>

            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-dudex-border">

              <button

                type="button"

                onClick={() => setProductModalOpen(false)}

                className="btn-secondary text-xs py-2 px-4"

              >

                Cancel

              </button>

              <button type="submit" disabled={whatsAppSaving || whatsAppLoading} className="btn-primary text-xs py-2 px-5 disabled:opacity-50">

                {whatsAppSaving ? 'Saving...' : whatsAppLoading ? 'Loading WhatsApp...' : 'Save Subscription'}

              </button>

            </div>

          </form>

        </div>

      )}

      {/* ============================================================== */}

      {/* MODAL 2: RECORD PAYMENT (ADVANCES NEXT RENEWAL CYCLE)           */}

      {/* ============================================================== */}

      {paymentModalOpen.isOpen && paymentModalOpen.product && (

        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">

          <form

            onSubmit={handlePaymentSubmit}

            className="bg-white rounded-xl max-w-md w-full p-6 shadow-elevated border border-dudex-border space-y-4 text-xs"

          >

            <div className="flex items-center justify-between pb-3 border-b border-dudex-border">

              <div>

                <h3 className="font-bold text-base text-dudex-primary">Record Payment</h3>

                <span className="text-[11px] text-dudex-muted">{paymentModalOpen.product.name}</span>

              </div>

              <button type="button" onClick={() => setPaymentModalOpen({ isOpen: false })}>

                <X className="w-5 h-5 text-gray-400" />

              </button>

            </div>

            <div className="p-3 bg-dudex-bg rounded-lg border border-dudex-border text-[11px] text-dudex-primary leading-relaxed">

              Recording this payment will automatically calculate and advance the next renewal date according to the billing cycle ({paymentModalOpen.product.billingFrequency})!

            </div>

            <div className="space-y-3">

              <div>

                <label className="font-semibold block mb-1">Amount Received (₹) *</label>

                <input

                  type="number"

                  value={payForm.amountReceived}

                  onChange={(e) => setPayForm({ ...payForm, amountReceived: Number(e.target.value) })}

                  className="input-dudex w-full font-bold text-sm"

                  required

                />

              </div>

              <div className="grid grid-cols-2 gap-3">

                <div>

                  <label className="font-semibold block mb-1">Payment Date</label>

                  <CustomDatePicker

                    value={payForm.paymentDate}

                    onChange={(val) => setPayForm({ ...payForm, paymentDate: val })}

                    placeholder="Select payment date"

                  />

                </div>

                <div>

                  <label className="font-semibold block mb-1">Payment Method</label>

                  <CustomSelect

                    value={payForm.paymentMethod}

                    onChange={(val) => setPayForm({ ...payForm, paymentMethod: val as any })}

                    options={[

                      { value: 'UPI', label: 'UPI' },

                      { value: 'Bank Transfer', label: 'Bank Transfer (NEFT/IMPS)' },

                      { value: 'Credit Card', label: 'Credit Card' },

                      { value: 'Debit Card', label: 'Debit Card' },

                      { value: 'Cash', label: 'Cash' },

                      { value: 'PayPal', label: 'PayPal' },

                      { value: 'Other', label: 'Other' },

                    ]}

                  />

                </div>

              </div>

              <div>

                <label className="font-semibold block mb-1">Transaction Reference / UTR Number</label>

                <input

                  type="text"

                  placeholder="e.g. UPI/20261110/883910"

                  value={payForm.transactionReference}

                  onChange={(e) => setPayForm({ ...payForm, transactionReference: e.target.value })}

                  className="input-dudex w-full font-mono"

                />

              </div>

              <div>

                <label className="font-semibold block mb-1">Notes</label>

                <input

                  type="text"

                  placeholder="Payment remarks"

                  value={payForm.notes}

                  onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}

                  className="input-dudex w-full"

                />

              </div>

            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-dudex-border">

              <button

                type="button"

                onClick={() => setPaymentModalOpen({ isOpen: false })}

                className="btn-secondary text-xs py-2 px-4"

              >

                Cancel

              </button>

              <button type="submit" className="btn-primary text-xs py-2 px-4">

                Confirm Payment & Advance Cycle

              </button>

            </div>

          </form>

        </div>

      )}

    </div>

  );

};
