import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  DomainItem,
  BusinessEmailAccount,
  GitHubAccount,
  SupabaseAccount,
  HostingAccount,
  CustomSection,
  SocialMediaAccount,
  ProductSubscription,
} from '../types';
import { DUDEX_LOGO_BASE64 } from '../constants/logoBase64';

export interface PDFExportOptions {
  includeSensitive: boolean;
  exportType: 'complete' | 'all_domains' | 'single_domain' | 'emails' | 'social' | 'products';
  selectedDomainId?: string;
  referenceDate?: string;
}

export interface PDFExportData {
  domains: DomainItem[];
  emailAccounts: BusinessEmailAccount[];
  githubAccounts: GitHubAccount[];
  supabaseAccounts: SupabaseAccount[];
  hostingAccounts: HostingAccount[];
  customSections: CustomSection[];
  socialAccounts: SocialMediaAccount[];
  products: ProductSubscription[];
}

export function generateHubPDF(data: PDFExportData, options: PDFExportOptions): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  // Embed lossless JSON backup payload directly in PDF metadata for instant restoration
  try {
    const rawJson = JSON.stringify(data);
    const b64Payload = btoa(unescape(encodeURIComponent(rawJson)));
    doc.setProperties({
      title: 'DudeX Innovations Complete Company Records',
      subject: 'Company Infrastructure Backup & Audit Export',
      author: 'DudeX Innovations Hub',
      keywords: `dudex_backup_payload::${b64Payload}`,
    });
  } catch (propErr) {
    console.warn('[PDF Generator] Embedded properties notice:', propErr);
  }

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;

  // DudeX Palette
  const C_PRIMARY: [number, number, number] = [91, 56, 40]; // #5B3828
  const C_SECONDARY: [number, number, number] = [139, 96, 70]; // #8B6046
  const C_ACCENT: [number, number, number] = [181, 138, 104]; // #B58A68
  const C_BEIGE: [number, number, number] = [237, 227, 217]; // #EDE3D9
  const C_TEXT: [number, number, number] = [45, 36, 31]; // #2D241F
  const C_BG_OFF: [number, number, number] = [248, 245, 241]; // #F8F5F1

  const sensitivePlaceholder = 'Hidden for security.';
  const val = (s?: string) => (s && s.trim() ? s : 'Not added');
  const secretVal = (s?: string) => {
    if (!options.includeSensitive) return sensitivePlaceholder;
    return s && s.trim() ? s : 'Not set';
  };

  const currentDateStr = options.referenceDate || new Date().toISOString().split('T')[0];
  const timeStamp = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  // ==========================================
  // 1. COVER PAGE (for complete or multi-section exports)
  // ==========================================
  let currentY = 70;

  // Embed DudeX Innovations Logo on Cover
  try {
    const logoWidth = 140;
    const logoHeight = 85;
    const logoX = (pageWidth - logoWidth) / 2;
    doc.addImage(DUDEX_LOGO_BASE64, 'JPEG', logoX, currentY, logoWidth, logoHeight);
    currentY += logoHeight + 25;
  } catch (err) {
    // Fallback if image rendering issue
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(24);
    doc.setTextColor(...C_PRIMARY);
    doc.text('DudeX Innovations', pageWidth / 2, currentY + 30, { align: 'center' });
    currentY += 50;
  }

  // Cover Page Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...C_PRIMARY);
  const titleText =
    options.exportType === 'complete'
      ? 'Complete Company Records'
      : options.exportType === 'all_domains'
      ? 'Domain & Infrastructure Records'
      : options.exportType === 'single_domain'
      ? `Domain Records — ${data.domains.find(d => d.id === options.selectedDomainId)?.projectName || 'Domain'}`
      : options.exportType === 'emails'
      ? 'Company Email Directory & Credentials'
      : options.exportType === 'social'
      ? 'Social Media Management Records'
      : 'Product Subscriptions & Renewals';
  doc.text(titleText, pageWidth / 2, currentY, { align: 'center' });
  currentY += 20;

  // Subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(...C_SECONDARY);
  doc.text(
    'DudeX Innovations Private Limited — Central Management Hub',
    pageWidth / 2,
    currentY,
    { align: 'center' }
  );
  currentY += 35;

  // Decorative divider
  doc.setDrawColor(...C_ACCENT);
  doc.setLineWidth(1.5);
  doc.line(margin + 60, currentY, pageWidth - margin - 60, currentY);
  currentY += 40;

  // Metadata Card on Cover
  doc.setFillColor(...C_BG_OFF);
  doc.roundedRect(margin + 30, currentY, contentWidth - 60, 184, 8, 8, 'F');
  doc.setDrawColor(...C_BEIGE);
  doc.roundedRect(margin + 30, currentY, contentWidth - 60, 184, 8, 8, 'D');

  const cardX = margin + 50;
  let metaY = currentY + 28;

  const addMetaRow = (label: string, value: string, highlight?: boolean) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...C_SECONDARY);
    doc.text(label, cardX, metaY);
    doc.setFont('helvetica', highlight ? 'bold' : 'normal');
    doc.setFontSize(10);
    doc.setTextColor(highlight ? 220 : C_TEXT[0], highlight ? 38 : C_TEXT[1], highlight ? 38 : C_TEXT[2]);
    doc.text(value, cardX + 160, metaY);
    metaY += 24;
  };

  addMetaRow('Document Classification:', 'Confidential — Company Internal Audit');
  addMetaRow('Generated On:', `${timeStamp} (Asia/Kolkata)`);
  addMetaRow('Total Domains Managed:', `${data.domains.length} Active Domains`);
  addMetaRow('Total Company Emails:', `${data.emailAccounts.length} Email Accounts`);
  addMetaRow('Total Subscriptions:', `${data.products.length} Client Products`);
  addMetaRow(
    'Sensitive Credentials:',
    options.includeSensitive
      ? 'INCLUDED (Explicit Administrator Access)'
      : 'REDACTED (Hidden for security)',
    options.includeSensitive
  );

  currentY += 215;

  // Confidentiality Notice
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9);
  doc.setTextColor(110, 93, 83);
  const noticeLines = [
    'CONFIDENTIALITY NOTICE:',
    'This document contains proprietary and confidential business infrastructure data belonging to DudeX Innovations Private Limited.',
    'Unauthorized distribution, copying, or public disclosure of domain keys, API tokens, or login handles is strictly prohibited.',
  ];
  doc.text(noticeLines, pageWidth / 2, currentY, { align: 'center', lineHeightFactor: 1.4 });

  // Footer on cover
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...C_SECONDARY);
  doc.text('DudeX Innovations — Proprietary Hub Documentation', pageWidth / 2, pageHeight - 30, {
    align: 'center',
  });

  // ==========================================
  // HELPER: Running header & footer
  // ==========================================
  const addPageHeader = (sectionTitle: string) => {
    doc.addPage();
    // Top banner
    doc.setFillColor(...C_PRIMARY);
    doc.rect(0, 0, pageWidth, 28, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    doc.text('DudeX Innovations — Company Hub', margin, 18);
    doc.setFont('helvetica', 'normal');
    doc.text(sectionTitle, pageWidth - margin, 18, { align: 'right' });

    // Footer
    const pageNum = doc.internal.pages.length - 1;
    doc.setDrawColor(...C_BEIGE);
    doc.line(margin, pageHeight - 30, pageWidth - margin, pageHeight - 30);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(110, 93, 83);
    doc.text(`Generated on ${timeStamp} | DudeX Innovations Hub`, margin, pageHeight - 18);
    doc.text(`Page ${pageNum}`, pageWidth - margin, pageHeight - 18, { align: 'right' });
  };

  // Determine which domains to output
  let targetDomains = data.domains;
  if (options.exportType === 'single_domain' && options.selectedDomainId) {
    targetDomains = data.domains.filter(d => d.id === options.selectedDomainId);
  } else if (options.exportType === 'social' || options.exportType === 'products' || options.exportType === 'emails') {
    targetDomains = [];
  }

  // ==========================================
  // DOMAIN-BY-DOMAIN OUTPUT (Strict Ordering)
  // ==========================================
  targetDomains.forEach((dom, index) => {
    addPageHeader(`Domain ${index + 1}: ${dom.projectName} (${dom.domainName})`);
    let yPos = 48;

    // Domain Title Banner
    doc.setFillColor(...C_BEIGE);
    doc.roundedRect(margin, yPos, contentWidth, 34, 4, 4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...C_PRIMARY);
    doc.text(
      `DOMAIN ${index + 1} — ${dom.projectName.toUpperCase()} (${dom.domainName})`,
      margin + 12,
      yPos + 22
    );
    yPos += 45;

    // ----------------------------------------------------
    // 1. DOMAIN NAME AND REGISTRATION DETAILS
    // ----------------------------------------------------
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...C_PRIMARY);
    doc.text('1. Domain Name and Registration Details', margin, yPos);
    yPos += 10;

    const regData = [
      ['Project Name', val(dom.projectName)],
      ['Business Entity', val(dom.businessName)],
      ['Domain Name', val(dom.domainName)],
      ['Domain Provider', val(dom.domainProvider + (dom.customProviderName ? ` (${dom.customProviderName})` : ''))],
      ['Purchase Email ID', val(dom.purchaseEmail)],
      ['Purchase Date', val(dom.purchaseDate)],
      ['Expiry Date', val(dom.expiryDate)],
      ['Renewal Date', val(dom.renewalDate)],
      ['Purchase Amount', dom.purchaseAmount ? `${dom.currency || 'INR'} ${dom.purchaseAmount}` : 'Not added'],
      ['Auto-Renew Status', dom.autoRenew ? 'Enabled (Auto-Renew Active)' : 'Disabled (Manual)'],
      ['Domain Provider Username', val(dom.providerUsername)],
      ['Domain Provider Password', secretVal(dom.providerPassword)],
      ['Login URL', val(dom.loginUrl)],
      ['Status', dom.status === 'needs_verification' ? 'Needs Verification' : dom.status],
      ['Additional Notes', val(dom.notes)],
    ];

    autoTable(doc, {
      startY: yPos,
      margin: { left: margin, right: margin },
      body: regData,
      theme: 'grid',
      tableWidth: 'auto',
      styles: {
        fontSize: 8.5,
        cellPadding: 4,
        textColor: C_TEXT,
        lineColor: C_BEIGE,
        lineWidth: 0.5,
      },
      columnStyles: {
        0: { fontStyle: 'bold', fillColor: [248, 245, 241], cellWidth: 140 },
        1: { cellWidth: 360 },
      },
    });

    // @ts-ignore
    yPos = doc.lastAutoTable.finalY + 18;

    // Check if we need space for Business Emails
    if (yPos > pageHeight - 160) {
      addPageHeader(`Domain ${index + 1}: ${dom.projectName} — Email Accounts`);
      yPos = 48;
    }

    // ----------------------------------------------------
    // 2. BUSINESS EMAIL ACCOUNTS
    // ----------------------------------------------------
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...C_PRIMARY);
    doc.text('2. Business Email Accounts', margin, yPos);
    yPos += 10;

    const domainEmails = data.emailAccounts.filter(e => e.domainId === dom.id);
    const zohoEmails = domainEmails.filter(e => e.provider === 'zoho');
    const googleEmails = domainEmails.filter(e => e.provider === 'google');
    const otherEmails = domainEmails.filter(e => e.provider !== 'zoho' && e.provider !== 'google');

    if (domainEmails.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(110, 93, 83);
      doc.text('No business email accounts registered under this domain.', margin + 10, yPos + 6);
      yPos += 22;
    } else {
      // Helper to render an email table
      const renderEmailTable = (title: string, accounts: BusinessEmailAccount[]) => {
        if (accounts.length === 0) return;
        if (yPos > pageHeight - 120) {
          addPageHeader(`Domain ${index + 1}: ${dom.projectName} — ${title}`);
          yPos = 48;
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...C_SECONDARY);
        doc.text(`${title} (${accounts.length} Account${accounts.length > 1 ? 's' : ''})`, margin + 4, yPos);
        yPos += 6;

        const rows = accounts.map((acc, aIdx) => {
          let credStr = secretVal(acc.password);
          if (acc.alternateCredentials && acc.alternateCredentials.length > 0) {
            const alts = acc.alternateCredentials
              .map(c => `${c.label}: ${secretVal(c.value)}`)
              .join(' | ');
            credStr += ` (Alts: ${alts})`;
          }
          return [
            `#${aIdx + 1} ${acc.accountDisplayName || 'Account'}`,
            acc.email,
            val(acc.username),
            credStr,
            val(acc.recoveryEmail),
            acc.twoFactorStatus || 'Enabled',
            acc.verificationStatus,
          ];
        });

        autoTable(doc, {
          startY: yPos,
          margin: { left: margin, right: margin },
          head: [['Account Name', 'Email Address', 'Username', 'Password / Credentials', 'Recovery Email', '2FA', 'Status']],
          body: rows,
          theme: 'striped',
          tableWidth: 'auto',
          headStyles: {
            fillColor: C_PRIMARY,
            textColor: [255, 255, 255],
            fontSize: 8,
            fontStyle: 'bold',
            cellPadding: 4,
          },
          styles: {
            fontSize: 7.5,
            cellPadding: 4,
            textColor: C_TEXT,
            lineColor: C_BEIGE,
          },
          columnStyles: {
            0: { fontStyle: 'bold', cellWidth: 75 },
            1: { cellWidth: 105 },
            2: { cellWidth: 55 },
            3: { cellWidth: 110 },
            4: { cellWidth: 75 },
            5: { cellWidth: 35 },
            6: { cellWidth: 45 },
          },
        });

        // @ts-ignore
        yPos = doc.lastAutoTable.finalY + 12;
      };

      renderEmailTable('Zoho Mail Accounts', zohoEmails);
      renderEmailTable('Google / Gmail Accounts', googleEmails);
      renderEmailTable('Microsoft Outlook / Other Accounts', otherEmails);
    }

    // Check space for Section 3
    if (yPos > pageHeight - 160) {
      addPageHeader(`Domain ${index + 1}: ${dom.projectName} — Development & Hosting`);
      yPos = 48;
    }

    // ----------------------------------------------------
    // 3. DEVELOPMENT AND WEBSITE ACCOUNTS
    // ----------------------------------------------------
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...C_PRIMARY);
    doc.text('3. Development & Website Accounts', margin, yPos);
    yPos += 10;

    const ghList = data.githubAccounts.filter(g => g.domainId === dom.id);
    const sbList = data.supabaseAccounts.filter(s => s.domainId === dom.id);
    const hostList = data.hostingAccounts.filter(h => h.domainId === dom.id);

    // 3.A GitHub
    const ghRows: string[][] = [];
    ghList.forEach((gh, gIdx) => {
      ghRows.push([
        `GitHub #${gIdx + 1}: ${gh.accountName || 'Repository'}`,
        `Username: ${val(gh.username)}\nEmail: ${val(gh.loginEmail)}\nRepo: ${val(gh.repoName)}\nURL: ${val(gh.repoUrl)}`,
        `Secret/Token: ${secretVal(gh.passwordOrSecret)}\nBranch: ${val(gh.mainBranch)}\nStatus: ${gh.verificationStatus}`,
      ]);
    });

    // 3.B Supabase
    const sbRows: string[][] = [];
    sbList.forEach((sb, sIdx) => {
      sbRows.push([
        `Supabase #${sIdx + 1}: ${sb.projectName || 'Database'}`,
        `Email: ${val(sb.loginEmail)}\nUsername: ${val(sb.username)}\nProject Ref: ${val(sb.projectRefId)}\nURL: ${val(sb.projectUrl)}`,
        `Password: ${secretVal(sb.password)}\nAnon Key: ${secretVal(sb.publishableKey)}\nRole Key: ${secretVal(sb.serviceRoleKey)}`,
      ]);
    });

    // 3.C Hosting
    const hostRows: string[][] = [];
    hostList.forEach((h, hIdx) => {
      hostRows.push([
        `Hosting #${hIdx + 1}: ${h.provider} (${h.hostingPlan || 'Cloud'})`,
        `Account Email: ${val(h.accountEmail)}\nUsername: ${val(h.username)}\nWebsite: ${val(h.websiteUrl)}\nProject: ${val(h.deploymentProjectName)}`,
        `Password: ${secretVal(h.password)}\nDeploy Status: ${h.deploymentStatus}\nDashboard: ${val(h.dashboardUrl)}`,
      ]);
    });

    const devCombinedRows = [...ghRows, ...sbRows, ...hostRows];

    if (devCombinedRows.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(110, 93, 83);
      doc.text('No development or hosting accounts linked to this domain.', margin + 10, yPos + 6);
      yPos += 22;
    } else {
      autoTable(doc, {
        startY: yPos,
        margin: { left: margin, right: margin },
        head: [['Account Category & Title', 'Configuration Details', 'Credentials & Secrets']],
        body: devCombinedRows,
        theme: 'grid',
      tableWidth: 'auto',
        headStyles: {
          fillColor: C_SECONDARY,
          textColor: [255, 255, 255],
          fontSize: 8,
          fontStyle: 'bold',
          cellPadding: 4,
        },
        styles: {
          fontSize: 7.5,
          cellPadding: 4,
          textColor: C_TEXT,
          lineColor: C_BEIGE,
        },
        columnStyles: {
          0: { fontStyle: 'bold', cellWidth: 120 },
          1: { cellWidth: 195 },
          2: { cellWidth: 185 },
        },
      });

      // @ts-ignore
      yPos = doc.lastAutoTable.finalY + 16;
    }

    // ----------------------------------------------------
    // 4. OTHER INFORMATION AND ADDITIONAL SERVICES
    // ----------------------------------------------------
    if (yPos > pageHeight - 140) {
      addPageHeader(`Domain ${index + 1}: ${dom.projectName} — Additional Services`);
      yPos = 48;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...C_PRIMARY);
    doc.text('4. Other Information and Additional Services', margin, yPos);
    yPos += 10;

    const domainSections = data.customSections.filter(s => s.domainId === dom.id);

    if (domainSections.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(110, 93, 83);
      doc.text('No custom business portals, certificates, or additional services added.', margin + 10, yPos + 6);
      yPos += 22;
    } else {
      domainSections.forEach((sec, sIdx) => {
        if (yPos > pageHeight - 110) {
          addPageHeader(`Domain ${index + 1}: ${dom.projectName} — ${sec.title}`);
          yPos = 48;
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...C_SECONDARY);
        doc.text(
          `Section 4.${sIdx + 1}: ${sec.title} ${sec.serviceName ? `(${sec.serviceName})` : ''}`,
          margin + 4,
          yPos
        );
        yPos += 6;

        const secRows: string[][] = sec.fields.map(f => [
          f.label,
          f.type === 'password' ? secretVal(f.value) : val(f.value),
          f.type.toUpperCase(),
        ]);

        if (sec.notes) {
          secRows.push(['Notes / Details', sec.notes, 'TEXT']);
        }
        if (sec.documentAttachmentName) {
          secRows.push(['Document Attachment', sec.documentAttachmentName, 'ATTACHMENT']);
        }

        autoTable(doc, {
          startY: yPos,
          margin: { left: margin, right: margin },
          head: [['Field Label', 'Field Value', 'Type']],
          body: secRows,
          theme: 'striped',
          tableWidth: 'auto',
          headStyles: {
            fillColor: [110, 93, 83],
            textColor: [255, 255, 255],
            fontSize: 7.5,
            cellPadding: 3,
          },
          styles: {
            fontSize: 7.5,
            cellPadding: 3,
            textColor: C_TEXT,
            lineColor: C_BEIGE,
          },
          columnStyles: {
            0: { fontStyle: 'bold', cellWidth: 130 },
            1: { cellWidth: 300 },
            2: { cellWidth: 70 },
          },
        });

        // @ts-ignore
        yPos = doc.lastAutoTable.finalY + 12;
      });
    }

    // ----------------------------------------------------
    // 5. IMPORTANT NOTES
    // ----------------------------------------------------
    if (yPos > pageHeight - 120) {
      addPageHeader(`Domain ${index + 1}: ${dom.projectName} — Important Notes`);
      yPos = 48;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...C_PRIMARY);
    doc.text('5. Important Notes', margin, yPos);
    yPos += 10;

    if (!dom.importantNotes || !dom.importantNotes.trim()) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(110, 93, 83);
      doc.text('No important notes added for this domain.', margin + 10, yPos + 6);
      yPos += 22;
    } else {
      autoTable(doc, {
        startY: yPos,
        margin: { left: margin, right: margin },
        head: [['Important Notes / Operational Instructions']],
        body: [[dom.importantNotes.trim()]],
        theme: 'grid',
        tableWidth: 'auto',
        headStyles: {
          fillColor: C_SECONDARY,
          textColor: [255, 255, 255],
          fontSize: 8,
          fontStyle: 'bold',
          cellPadding: 4,
        },
        styles: {
          fontSize: 8,
          cellPadding: 6,
          textColor: C_TEXT,
          lineColor: C_BEIGE,
        },
      });

      // @ts-ignore
      yPos = doc.lastAutoTable.finalY + 16;
    }

    // ----------------------------------------------------
    // 6. RELATED PRODUCT SUBSCRIPTIONS
    // ----------------------------------------------------
    if (yPos > pageHeight - 120) {
      addPageHeader(`Domain ${index + 1}: ${dom.projectName} — Related Products`);
      yPos = 48;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...C_PRIMARY);
    doc.text('6. Related Product Subscriptions', margin, yPos);
    yPos += 10;

    const domainProducts = data.products.filter(p => p.associatedDomainId === dom.id || p.associatedDomainName === dom.domainName);

    if (domainProducts.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(110, 93, 83);
      doc.text('No client product subscriptions currently linked to this domain.', margin + 10, yPos + 6);
      yPos += 24;
    } else {
      const prodRows = domainProducts.map(p => [
        p.name,
        `${p.customer.name}\n${p.customer.companyName || ''}\n${p.customer.email}`,
        `${p.currency || 'INR'} ${p.subscriptionAmount}\n(${p.billingFrequency})`,
        val(p.renewalDate),
        p.paymentStatus,
      ]);

      autoTable(doc, {
        startY: yPos,
        margin: { left: margin, right: margin },
        head: [['Product Name', 'Customer Details', 'Amount / Frequency', 'Renewal Date', 'Payment Status']],
        body: prodRows,
        theme: 'grid',
      tableWidth: 'auto',
        headStyles: {
          fillColor: C_PRIMARY,
          textColor: [255, 255, 255],
          fontSize: 7.5,
          fontStyle: 'bold',
          cellPadding: 4,
        },
        styles: {
          fontSize: 7.5,
          cellPadding: 4,
          textColor: C_TEXT,
          lineColor: C_BEIGE,
        },
        columnStyles: {
          0: { fontStyle: 'bold', cellWidth: 115 },
          1: { cellWidth: 145 },
          2: { cellWidth: 90 },
          3: { cellWidth: 80 },
          4: { cellWidth: 65 },
        },
      });

      // @ts-ignore
      yPos = doc.lastAutoTable.finalY + 20;
    }
  });

  // ==========================================
  // COMPANY EMAIL DIRECTORY (ALL DOMAIN & STANDALONE EMAILS)
  // ==========================================
  const standaloneEmails = data.emailAccounts.filter((e) => !e.domainId);
  if (
    options.exportType === 'complete' ||
    options.exportType === 'emails' ||
    (options.exportType === 'all_domains' && standaloneEmails.length > 0)
  ) {
    addPageHeader('Company Email Directory & Credentials');
    let yPos = 48;

    doc.setFillColor(...C_BEIGE);
    doc.roundedRect(margin, yPos, contentWidth, 34, 4, 4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...C_PRIMARY);
    doc.text('COMPANY EMAIL DIRECTORY (ALL ACCOUNTS)', margin + 12, yPos + 22);
    yPos += 45;

    const targetEmails =
      options.exportType === 'all_domains' ? standaloneEmails : data.emailAccounts;

    if (targetEmails.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(110, 93, 83);
      doc.text('No company email accounts registered.', margin + 10, yPos + 6);
    } else {
      const emailDirectoryRows = targetEmails.map((acc) => {
        const linkedDom = acc.domainId ? data.domains.find((d) => d.id === acc.domainId) : undefined;
        let credStr = secretVal(acc.password);
        if (acc.alternateCredentials && acc.alternateCredentials.length > 0) {
          const alts = acc.alternateCredentials
            .map((c) => `${c.label}: ${secretVal(c.value)}`)
            .join(' | ');
          credStr += ` (Alts: ${alts})`;
        }
        return [
          acc.provider.toUpperCase(),
          acc.accountDisplayName || 'Mailbox',
          acc.email,
          linkedDom ? `${linkedDom.domainName} (${linkedDom.projectName})` : 'Standalone (No Domain)',
          credStr,
          acc.twoFactorStatus || 'Enabled',
        ];
      });

      autoTable(doc, {
        startY: yPos,
        margin: { left: margin, right: margin },
        head: [['Provider', 'Label', 'Email Address', 'Belongs To Domain', 'Password', '2FA']],
        body: emailDirectoryRows,
        theme: 'striped',
        tableWidth: 'auto',
        headStyles: {
          fillColor: C_PRIMARY,
          textColor: [255, 255, 255],
          fontSize: 8,
          fontStyle: 'bold',
          cellPadding: 4,
        },
        styles: {
          fontSize: 7.5,
          cellPadding: 4,
          textColor: C_TEXT,
          lineColor: C_BEIGE,
        },
        columnStyles: {
          0: { fontStyle: 'bold', cellWidth: 50 },
          1: { cellWidth: 75 },
          2: { cellWidth: 115 },
          3: { cellWidth: 105 },
          4: { cellWidth: 115 },
          5: { cellWidth: 40 },
        },
      });
    }
  }

  // ==========================================
  // AFTER ALL DOMAINS — SOCIAL MEDIA DETAILS
  // ==========================================
  if (options.exportType === 'complete' || options.exportType === 'social') {
    addPageHeader('Social Media Management Records');
    let yPos = 48;

    doc.setFillColor(...C_BEIGE);
    doc.roundedRect(margin, yPos, contentWidth, 34, 4, 4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...C_PRIMARY);
    doc.text('SOCIAL MEDIA MANAGEMENT RECORDS', margin + 12, yPos + 22);
    yPos += 45;

    const socialRows = data.socialAccounts.map(s => {
      let cred = secretVal(s.password);
      if (s.alternateCredentials && s.alternateCredentials.length > 0) {
        const alts = s.alternateCredentials
          .map(c => `${c.label}: ${secretVal(c.value)}`)
          .join(' | ');
        cred += ` (${alts})`;
      }
      return [
        s.platform,
        s.businessName,
        `@${s.username}\n(${s.accountName})`,
        s.loginEmail,
        cred,
        s.twoFactorStatus,
        val(s.profileUrl),
      ];
    });

    autoTable(doc, {
      startY: yPos,
      margin: { left: margin, right: margin },
      head: [['Platform', 'Business Unit', 'Handle / Display', 'Login Email', 'Password / Secret', '2FA', 'Profile URL']],
      body: socialRows,
      theme: 'striped',
      tableWidth: 'auto',
      headStyles: {
        fillColor: C_PRIMARY,
        textColor: [255, 255, 255],
        fontSize: 8,
        fontStyle: 'bold',
        cellPadding: 4,
      },
      styles: {
        fontSize: 7.5,
        cellPadding: 4,
        textColor: C_TEXT,
        lineColor: C_BEIGE,
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 55 },
        1: { cellWidth: 75 },
        2: { cellWidth: 75 },
        3: { cellWidth: 85 },
        4: { cellWidth: 80 },
        5: { cellWidth: 40 },
        6: { cellWidth: 80 },
      },
    });
  }

  // ==========================================
  // AFTER SOCIAL MEDIA — COMPLETE PRODUCT & RENEWAL RECORDS
  // ==========================================
  if (options.exportType === 'complete' || options.exportType === 'products') {
    addPageHeader('Complete Product & Renewal Records');
    let yPos = 48;

    doc.setFillColor(...C_BEIGE);
    doc.roundedRect(margin, yPos, contentWidth, 34, 4, 4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...C_PRIMARY);
    doc.text('COMPLETE PRODUCT & RENEWAL RECORDS', margin + 12, yPos + 22);
    yPos += 45;

    const allProdRows = data.products.map(p => {
      const histCount = p.paymentHistory ? p.paymentHistory.length : 0;
      const lastPay = histCount > 0 ? p.paymentHistory[0].paymentDate : 'None';
      return [
        p.name,
        val(p.associatedDomainName),
        `${p.customer.name}\n${p.customer.email}\n${p.customer.phone || ''}`,
        `${p.currency || 'INR'} ${p.subscriptionAmount}\n(${p.billingFrequency})`,
        val(p.renewalDate),
        p.reminderConfig?.recipientEmail || 'dudexinnovations@gmail.com',
        p.paymentStatus,
        `${histCount} paid (Last: ${lastPay})`,
      ];
    });

    autoTable(doc, {
      startY: yPos,
      margin: { left: margin, right: margin },
      head: [['Product Name', 'Domain', 'Customer Details', 'Amount / Cycle', 'Renewal Date', 'Reminder Email', 'Payment Status', 'History']],
      body: allProdRows,
      theme: 'grid',
      tableWidth: 'auto',
      headStyles: {
        fillColor: C_PRIMARY,
        textColor: [255, 255, 255],
        fontSize: 7.5,
        fontStyle: 'bold',
        cellPadding: 4,
      },
      styles: {
        fontSize: 7,
        cellPadding: 4,
        textColor: C_TEXT,
        lineColor: C_BEIGE,
      },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 80 },
        1: { cellWidth: 60 },
        2: { cellWidth: 95 },
        3: { cellWidth: 55 },
        4: { cellWidth: 50 },
        5: { cellWidth: 65 },
        6: { cellWidth: 45 },
        7: { cellWidth: 40 },
      },
    });
  }

  // Save the document
  const fileName = `DudeX_Innovations_${options.exportType === 'complete' ? 'Complete_Company_Records' : options.exportType}_${currentDateStr}.pdf`;
  doc.save(fileName);
  return fileName;
}
