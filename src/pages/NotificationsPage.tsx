import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  Bell,
  CheckCircle2,
  Calendar,
  Clock,
  User,
  Mail,
  Phone,
  DollarSign,
  Globe,
  Trash2,
  CheckCheck,
  Search,
  ArrowRight,
  Filter,
} from 'lucide-react';

export const NotificationsPage: React.FC = () => {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    clearAllNotifications,
    simulatedDate,
  } = useApp();

  const navigate = useNavigate();
  const [filterType, setFilterType] = useState<'all' | 'unread' | 'due' | 'upcoming'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const unreadCount = notifications.filter((n) => !n.read).length;
  const dueCount = notifications.filter((n) => n.type === 'renewal_due').length;
  const upcomingCount = notifications.filter((n) => n.type === 'renewal_upcoming').length;

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      // Filter by tab
      if (filterType === 'unread' && n.read) return false;
      if (filterType === 'due' && n.type !== 'renewal_due') return false;
      if (filterType === 'upcoming' && n.type !== 'renewal_upcoming') return false;

      // Filter by search
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const matchTitle = n.title.toLowerCase().includes(query);
        const matchProduct = (n.productName || '').toLowerCase().includes(query);
        const matchCustomer = (n.customerName || '').toLowerCase().includes(query);
        const matchEmail = (n.customerEmail || '').toLowerCase().includes(query);
        const matchDomain = (n.domainName || '').toLowerCase().includes(query);
        return matchTitle || matchProduct || matchCustomer || matchEmail || matchDomain;
      }
      return true;
    });
  }, [notifications, filterType, searchTerm]);

  return (
    <div className="space-y-6 animate-in fade-in duration-150">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-dudex-primary dark:text-[#EDE3D9]">
              Renewal &amp; System Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 text-xs font-bold">
                {unreadCount} Unread
              </span>
            )}
          </div>
          <p className="text-xs text-dudex-muted dark:text-[#BAA79B] mt-1">
            Separately view, track and manage all customer subscription renewal notices.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {unreadCount > 0 && (
            <button
              onClick={markAllNotificationsRead}
              className="btn-secondary text-xs py-2 px-3 flex items-center gap-1.5"
              title="Mark all notifications as read"
            >
              <CheckCheck className="w-4 h-4 text-emerald-600" />
              <span>Mark All Read</span>
            </button>
          )}

          {notifications.length > 0 && (
            <button
              onClick={clearAllNotifications}
              className="btn-secondary text-xs py-2 px-3 text-red-600 hover:text-red-700 flex items-center gap-1.5"
              title="Clear all notifications"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear All</span>
            </button>
          )}

          <button
            onClick={() => navigate('/products-reminders')}
            className="btn-primary text-xs py-2 px-4 flex items-center gap-1.5"
          >
            <span>Products Hub</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-[#231914] p-3 rounded-xl border border-dudex-border dark:border-[#3D2D24] shadow-subtle">
        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
          <button
            onClick={() => setFilterType('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterType === 'all'
                ? 'bg-[#5B3828] text-white shadow-sm'
                : 'text-dudex-text hover:bg-dudex-bg text-dudex-muted'
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            onClick={() => setFilterType('unread')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterType === 'unread'
                ? 'bg-[#5B3828] text-white shadow-sm'
                : 'text-dudex-text hover:bg-dudex-bg text-dudex-muted'
            }`}
          >
            Unread ({unreadCount})
          </button>
          <button
            onClick={() => setFilterType('due')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterType === 'due'
                ? 'bg-[#5B3828] text-white shadow-sm'
                : 'text-dudex-text hover:bg-dudex-bg text-dudex-muted'
            }`}
          >
            Due Today ({dueCount})
          </button>
          <button
            onClick={() => setFilterType('upcoming')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterType === 'upcoming'
                ? 'bg-[#5B3828] text-white shadow-sm'
                : 'text-dudex-text hover:bg-dudex-bg text-dudex-muted'
            }`}
          >
            Upcoming ({upcomingCount})
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-dudex-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by client, product or domain..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-dudex-bg/60 dark:bg-[#1E1510] rounded-lg border border-dudex-border dark:border-[#3D2D24] focus:outline-none focus:border-dudex-secondary"
          />
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {filteredNotifications.length === 0 ? (
          <div className="bg-white dark:bg-[#231914] rounded-xl border border-dudex-border dark:border-[#3D2D24] p-12 text-center shadow-subtle">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-3 opacity-50" />
            <h3 className="font-semibold text-dudex-primary dark:text-[#EDE3D9] text-base">
              No notifications found
            </h3>
            <p className="text-xs text-dudex-muted dark:text-[#BAA79B] mt-1 max-w-sm mx-auto">
              {searchTerm
                ? 'No notifications match your current search query.'
                : 'All subscription renewals are up to date! New automated alerts will appear here at the scheduled date and time.'}
            </p>
          </div>
        ) : (
          filteredNotifications.map((n) => {
            const formattedAmount = new Intl.NumberFormat('en-IN', {
              style: 'currency',
              currency: n.currency || 'INR',
              maximumFractionDigits: 0,
            }).format(n.amount);

            const recipients = n.recipientEmails && n.recipientEmails.length > 0
              ? n.recipientEmails
              : [n.recipientEmail || 'founderdx@gmail.com'];

            return (
              <div
                key={n.id}
                className={`bg-white dark:bg-[#231914] rounded-xl border transition-all p-4 shadow-subtle hover:shadow-elevated ${
                  !n.read
                    ? 'border-amber-300 dark:border-amber-700/60 bg-amber-50/20'
                    : 'border-dudex-border dark:border-[#3D2D24]'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  {/* Left Column: Notification Core Info */}
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          n.type === 'renewal_due'
                            ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        <Bell className="w-3 h-3" />
                        {n.type === 'renewal_due' ? 'Renewal Due Today' : 'Upcoming Renewal'}
                      </span>

                      {!n.read ? (
                        <span className="w-2 h-2 rounded-full bg-amber-500" title="Unread" />
                      ) : (
                        <span className="text-[10px] text-dudex-muted uppercase tracking-wider font-semibold">
                          Read
                        </span>
                      )}

                      <span className="text-xs text-dudex-muted">
                        • Received: {new Date(n.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <h2 className="text-sm sm:text-base font-bold text-dudex-primary dark:text-[#EDE3D9]">
                      {n.title}
                    </h2>

                    <p className="text-xs text-dudex-text dark:text-[#D4A373] leading-relaxed">
                      {n.message}
                    </p>

                    {/* Metadata Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-dudex-border/60 dark:border-[#3D2D24]/60 text-xs">
                      <div>
                        <span className="text-[10px] font-semibold text-dudex-muted uppercase block">
                          Due Date &amp; Time
                        </span>
                        <span className="font-mono font-bold text-dudex-text dark:text-[#EDE3D9] flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-dudex-secondary" />
                          {n.renewalDate} {n.reminderTime ? `at ${n.reminderTime} IST` : ''}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] font-semibold text-dudex-muted uppercase block">
                          Subscription Fee
                        </span>
                        <span className="font-bold text-dudex-primary dark:text-emerald-400 mt-0.5 block">
                          {formattedAmount} ({n.paymentStatus})
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] font-semibold text-dudex-muted uppercase block">
                          Customer
                        </span>
                        <span className="text-dudex-text dark:text-[#EDE3D9] font-medium mt-0.5 block truncate">
                          {n.customerName}
                        </span>
                      </div>

                      <div>
                        <span className="text-[10px] font-semibold text-dudex-muted uppercase block">
                          Domain
                        </span>
                        <span className="text-dudex-secondary dark:text-[#D4A373] font-mono mt-0.5 block truncate">
                          {n.domainName}
                        </span>
                      </div>
                    </div>

                    {/* Target Recipient Emails */}
                    <div className="text-[11px] text-dudex-muted pt-1 flex items-center gap-1.5 flex-wrap">
                      <Mail className="w-3 h-3 text-dudex-secondary shrink-0" />
                      <span>Configured Recipients:</span>
                      <strong className="text-dudex-text dark:text-[#EDE3D9]">
                        {recipients.join(', ')}
                      </strong>
                    </div>
                  </div>

                  {/* Right Column: Actions (Note: NO Gmail link as requested!) */}
                  <div className="flex lg:flex-col items-center justify-end gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-dudex-border/60">
                    <button
                      onClick={() => markNotificationRead(n.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                        !n.read
                          ? 'bg-[#5B3828] text-white hover:bg-[#462A1E]'
                          : 'btn-secondary'
                      }`}
                    >
                      {!n.read ? 'Mark as Read' : 'Mark Unread'}
                    </button>

                    <button
                      onClick={() => navigate('/products-reminders')}
                      className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1 text-dudex-primary dark:text-[#D4A373]"
                      title="Manage this product subscription"
                    >
                      <span>Manage Product</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>

                    <button
                      onClick={() => deleteNotification(n.id)}
                      className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                      title="Dismiss & Delete Notification"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
