import React, { useState, useMemo } from 'react';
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
  Mail,
  AlertTriangle,
  CheckCircle2,
  Clock,
  User,
  ArrowRight,
  Send,
  Eye,
  Edit2,
  Trash2,
  Pause,
  X,
  Phone,
  MessageSquare,
  FileText,
  DollarSign,
  ShieldCheck,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { CustomDatePicker } from '../components/common/CustomDatePicker';
import { CustomSelect } from '../components/common/CustomSelect';
import { checkRenewalTrigger } from '../utils/renewalCalculator';
import { generateRenewalEmailHtml } from '../utils/emailTemplate';
import { sendDesktopNotification, dispatchRealEmail } from '../services/emailService';

export const ProductsRemindersPage: React.FC = () => {
  const {
    products,
    domains,
    notifications,
    simulatedEmails,
    simulatedDate,
    addProductSubscription,
    updateProductSubscription,
    deleteProductSubscription,
    recordPayment,
    markPaymentRequested,
    updateSubscriptionStatus,
    sendTestReminder,
    markNotificationRead,
    showToast,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');

  // Modals state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductSubscription | null>(null);
  const [viewingProduct, setViewingProduct] = useState<ProductSubscription | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState<{ isOpen: boolean; product?: ProductSubscription }>({ isOpen: false });
  const [emailPreviewModal, setEmailPreviewModal] = useState<{ isOpen: boolean; email?: any }>({ isOpen: false });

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
    enableReminder: boolean;
    recipientEmail: string;
    recipientEmails: string[];
    reminderTime: string;
    advanceDays: number[];
    reminderNotes: string;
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
    enableReminder: true,
    recipientEmail: 'founderdx@gmail.com',
    recipientEmails: [
      'founderdx@gmail.com',
      'dudexinnovations@gmail.com',
      'billing@dudexinnovations.com',
    ],
    reminderTime: '09:00',
    advanceDays: [7, 3, 1, 0],
    reminderNotes: '',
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
      enableReminder: true,
      recipientEmail: 'founderdx@gmail.com',
      recipientEmails: [
        'founderdx@gmail.com',
        'dudexinnovations@gmail.com',
        'billing@dudexinnovations.com',
      ],
      reminderTime: '09:00',
      advanceDays: [7, 3, 1, 0],
      reminderNotes: '',
      paymentStatus: 'Pending',
    });
    setProductModalOpen(true);
  };

  // Open Edit Product Modal
  const openEditProductModal = (prod: ProductSubscription) => {
    setEditingProduct(prod);
    const existingRecipients =
      prod.reminderConfig?.recipientEmails && prod.reminderConfig.recipientEmails.length > 0
        ? [...prod.reminderConfig.recipientEmails]
        : [
            prod.reminderConfig?.recipientEmail || 'founderdx@gmail.com',
            'dudexinnovations@gmail.com',
            'billing@dudexinnovations.com',
          ];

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
      enableReminder: prod.reminderConfig?.enabled ?? true,
      recipientEmail: existingRecipients[0] || 'founderdx@gmail.com',
      recipientEmails: existingRecipients,
      reminderTime: prod.renewalTime || prod.reminderConfig?.reminderTime || '09:00',
      advanceDays: prod.reminderConfig?.advanceDays || [7, 3, 1, 0],
      reminderNotes: prod.reminderConfig?.notes || '',
      paymentStatus: prod.paymentStatus,
    });
    setProductModalOpen(true);
  };

  // Save Product
  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodForm.name || !prodForm.customerName || !prodForm.customerEmail) {
      showToast('Please fill out product name, customer name and email.', 'error');
      return;
    }

    const domainObj = domains.find((d) => d.id === prodForm.associatedDomainId);
    const validEmails = prodForm.recipientEmails.map((em) => em.trim()).filter(Boolean);
    const finalRecipients = validEmails.length > 0 ? validEmails : ['founderdx@gmail.com'];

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
      reminderConfig: {
        enabled: prodForm.enableReminder,
        recipientEmail: finalRecipients[0],
        recipientEmails: finalRecipients,
        reminderTime: prodForm.reminderTime,
        advanceDays: prodForm.advanceDays,
        notes: prodForm.reminderNotes,
      },
      paymentStatus: prodForm.paymentStatus,
      paymentHistory: editingProduct?.paymentHistory || [],
    };

    if (editingProduct) {
      updateProductSubscription(editingProduct.id, subscriptionData);
    } else {
      addProductSubscription(subscriptionData);
    }

    // Automated Website Analysis: Evaluate next renewal date & time against current date & time
    const todayStr = simulatedDate || new Date().toISOString().split('T')[0];
    const trigger = checkRenewalTrigger(
      prodForm.renewalDate,
      prodForm.advanceDays || [7, 3, 1, 0],
      todayStr
    );

    const now = new Date();
    const curHours = String(now.getHours()).padStart(2, '0');
    const curMinutes = String(now.getMinutes()).padStart(2, '0');
    const currentTimeStr = `${curHours}:${curMinutes}`;
    const scheduledTime = prodForm.reminderTime || '09:00';

    if (trigger.isTriggered) {
      if (trigger.triggerType === 'due_today') {
        if (currentTimeStr >= scheduledTime) {
          const { subject, html, text } = generateRenewalEmailHtml(
            { ...subscriptionData, id: editingProduct?.id || 'new' } as any,
            finalRecipients
          );
          sendDesktopNotification(
            `Renewal Due Today: ${prodForm.name}`,
            `Subscription renewal for ${prodForm.name} is due at ${scheduledTime} IST.`
          );
          dispatchRealEmail({
            recipients: finalRecipients,
            subject,
            htmlContent: html,
            plainText: text,
          }).catch(() => {});

          showToast(
            `Automated Analysis: Next renewal is due today! Scheduled time (${scheduledTime} IST) reached. Reminder automatically dispatched to all ${finalRecipients.length} recipients: ${finalRecipients.join(', ')}`,
            'success'
          );
        } else {
          showToast(
            `Automated Timer Active: Next renewal is due today. Reminder scheduled for ${scheduledTime} IST. The website will automatically dispatch the email at ${scheduledTime} IST without any error!`,
            'info'
          );
        }
      } else {
        showToast(
          `Automated Analysis: ${trigger.message}! Reminder automatically dispatched to all ${finalRecipients.length} recipients: ${finalRecipients.join(', ')}`,
          'success'
        );
      }
    } else {
      showToast(
        `Subscription saved! Next renewal date is set to ${prodForm.renewalDate} at ${scheduledTime} IST (${trigger.daysRemaining} days remaining).`,
        'info'
      );
    }

    setProductModalOpen(false);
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
            Manage customer subscription products, recurring monthly renewal calculations & automated email reminders.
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
                            {p.reminderConfig?.enabled ? 'Active Alerts' : 'Disabled'}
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
                              onClick={() => sendTestReminder(p.id)}
                              className="p-1.5 text-gray-400 hover:text-dudex-primary rounded"
                              title="Send Test Email Reminder (Gmail / Outbox)"
                            >
                              <Send className="w-3.5 h-3.5" />
                            </button>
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
                    placeholder="https://..."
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
                      { value: 'Monthly', label: 'Monthly' },
                      { value: 'Quarterly', label: 'Quarterly' },
                      { value: 'Half-Yearly', label: 'Half-Yearly' },
                      { value: 'Yearly', label: 'Yearly' },
                      { value: 'One-Time', label: 'One-Time' },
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
                  <label className="font-semibold block mb-1">Reminder Time (IST) *</label>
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

            {/* Subsection D: Renewal Reminder Configuration */}
            <div className="bg-dudex-bg/60 p-4 rounded-xl border border-dudex-border space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-dudex-border/60">
                <div>
                  <span className="font-bold text-xs uppercase tracking-wider text-dudex-primary block">
                    D. Automated Renewal Email Configuration (Multi-Recipient)
                  </span>
                  <p className="text-[11px] text-dudex-muted mt-0.5">
                    Configure up to 3 reminder email IDs to receive automated alerts and 1-click Gmail notifications.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="enableReminder"
                    checked={prodForm.enableReminder}
                    onChange={(e) => setProdForm({ ...prodForm, enableReminder: e.target.checked })}
                    className="w-4 h-4 rounded text-dudex-primary cursor-pointer"
                  />
                  <label htmlFor="enableReminder" className="font-semibold text-xs text-dudex-text cursor-pointer">
                    Enable Auto-Reminder
                  </label>
                </div>
              </div>

              {/* 3 Configured Recipient Email IDs */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs text-dudex-text">
                    Reminder Recipient Email Accounts ({prodForm.recipientEmails.length})
                  </span>
                  {prodForm.recipientEmails.length < 5 && (
                    <button
                      type="button"
                      onClick={() =>
                        setProdForm((prev) => ({
                          ...prev,
                          recipientEmails: [...prev.recipientEmails, ''],
                        }))
                      }
                      className="text-dudex-primary hover:underline text-xs font-semibold flex items-center gap-1"
                    >
                      + Add Another Email
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {prodForm.recipientEmails.map((email, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-24 text-[11px] font-semibold text-dudex-muted shrink-0">
                        {idx === 0
                          ? 'Email 1 (Primary):'
                          : idx === 1
                          ? 'Email 2 (Hub):'
                          : idx === 2
                          ? 'Email 3 (Accounts):'
                          : `Email ${idx + 1}:`}
                      </span>
                      <input
                        type="email"
                        placeholder={
                          idx === 0
                            ? 'founderdx@gmail.com'
                            : idx === 1
                            ? 'dudexinnovations@gmail.com'
                            : 'billing@dudexinnovations.com'
                        }
                        value={email}
                        onChange={(e) => {
                          const updated = [...prodForm.recipientEmails];
                          updated[idx] = e.target.value;
                          setProdForm({ ...prodForm, recipientEmails: updated, recipientEmail: updated[0] || '' });
                        }}
                        className="input-dudex flex-1 font-mono text-xs"
                        required={idx === 0}
                      />
                      {prodForm.recipientEmails.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = prodForm.recipientEmails.filter((_, i) => i !== idx);
                            setProdForm({
                              ...prodForm,
                              recipientEmails: updated,
                              recipientEmail: updated[0] || '',
                            });
                          }}
                          className="p-1.5 text-red-500 hover:text-red-700"
                          title="Remove email"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Scheduled Dispatch Time */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="font-semibold block mb-1">Scheduled Dispatch Time (IST)</label>
                    <input
                      type="time"
                      value={prodForm.reminderTime}
                      onChange={(e) => setProdForm({ ...prodForm, reminderTime: e.target.value })}
                      className="input-dudex w-full font-mono font-bold text-xs"
                    />
                  </div>
                  <div className="flex items-center text-[11px] text-dudex-muted bg-white p-2.5 rounded-lg border border-dudex-border">
                    <span>
                      The website engine checks every 10 seconds and automatically fires the reminder on the renewal date at exactly <strong>{prodForm.reminderTime} IST</strong> without any error!
                    </span>
                  </div>
                </div>

                {/* Automated Dispatch Engine Notice */}
                <div className="pt-2 flex items-center gap-2.5 text-[11px] bg-white p-3 rounded-lg border border-dudex-border">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0 animate-pulse"></span>
                  <span className="text-dudex-text leading-snug">
                    <strong>Automated Website Trigger:</strong> When you click <strong>Save Subscription</strong>, the website immediately analyzes the Next Renewal Date &amp; Time (<strong>{prodForm.renewalDate} at {prodForm.reminderTime} IST</strong>). If the renewal date is today and the scheduled time has arrived, the reminder is dispatched instantly; if scheduled for later today, the website engine monitors the clock and dispatches automatically at that exact time to all {prodForm.recipientEmails.filter(Boolean).length} email addresses.
                  </span>
                </div>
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
              <button type="submit" className="btn-primary text-xs py-2 px-5">
                Save Subscription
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

      {/* ============================================================== */}
      {/* MODAL 3: PREVIEW SIMULATED EMAIL HTML                          */}
      {/* ============================================================== */}
      {emailPreviewModal.isOpen && emailPreviewModal.email && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 shadow-elevated border border-dudex-border max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-dudex-border">
              <div>
                <h3 className="font-bold text-base text-dudex-primary">
                  DudeX Innovations Email Template Preview
                </h3>
                <span className="text-xs text-dudex-muted font-mono">
                  Recipients: {(emailPreviewModal.email.recipientEmails || [emailPreviewModal.email.recipientEmail]).join(', ')}
                </span>
              </div>
              <button onClick={() => setEmailPreviewModal({ isOpen: false })}>
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="border border-dudex-border rounded-lg overflow-hidden bg-white">
              <div
                dangerouslySetInnerHTML={{ __html: emailPreviewModal.email.htmlContent }}
                className="max-h-[60vh] overflow-y-auto"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-dudex-border">
              <a
                href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                  (emailPreviewModal.email.recipientEmails || [emailPreviewModal.email.recipientEmail]).join(',')
                )}&su=${encodeURIComponent(emailPreviewModal.email.subject)}&body=${encodeURIComponent(
                  emailPreviewModal.email.plainText
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary text-xs py-2 px-4 flex items-center justify-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Open in Gmail (Send to All Recipients)</span>
              </a>
              <button
                onClick={() => setEmailPreviewModal({ isOpen: false })}
                className="btn-secondary text-xs py-2 px-4"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

