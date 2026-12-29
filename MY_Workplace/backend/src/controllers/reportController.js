const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const asyncHandler = require('../utils/asyncHandler');
const ticketService = require('../services/ticketService');

async function getRows(req) {
  const result = await ticketService.listTickets({
    ...req.query,
    page: 1,
    limit: 10000,
    offset: 0,
    sortBy: 'CreatedDate',
    sortOrder: 'DESC'
  }, req.user);
  return result.rows || [];
}

function formatDateStr(dateVal) {
  if (!dateVal) return '-';
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch (e) {
    return '-';
  }
}

function getReportTitle(roleName) {
  switch (roleName) {
    case 'HR Executive':
      return 'HR EXECUTIVE PERFORMANCE & TICKET ANALYTICS REPORT';
    case 'HR Manager':
      return 'HR MANAGER AUTHORIZED WORKFLOW TICKET ANALYTICS REPORT';
    case 'HR Head':
      return 'HR HEAD ORGANIZATION-WIDE TICKET ANALYTICS REPORT';
    case 'Super Admin':
      return 'SUPER ADMIN GLOBAL HR TICKETING ANALYTICS REPORT';
    default:
      return 'HR TICKETING ANALYTICS REPORT';
  }
}

function getVisualDataBar(percentage) {
  const pct = Math.min(Math.max(percentage, 0), 100);
  const filledCount = Math.round((pct / 100) * 10);
  const emptyCount = 10 - filledCount;
  return '█'.repeat(filledCount) + '░'.repeat(emptyCount) + ` ${pct.toFixed(1)}%`;
}

function polarToCartesian(centerX, centerY, radius, angleInRadians) {
  return {
    x: centerX + (radius * Math.cos(angleInRadians)),
    y: centerY + (radius * Math.sin(angleInRadians))
  };
}

function describeArc(x, y, radius, startAngle, endAngle) {
  const start = polarToCartesian(x, y, radius, endAngle);
  const end = polarToCartesian(x, y, radius, startAngle);
  const largeArcFlag = endAngle - startAngle <= Math.PI ? '0' : '1';
  return [
    'M', start.x, start.y,
    'A', radius, radius, 0, largeArcFlag, 0, end.x, end.y
  ].join(' ');
}

exports.excel = asyncHandler(async (req, res) => {
  const rows = await getRows(req);
  const total = rows.length;
  const user = req.user || {};
  const reportTitle = getReportTitle(user.roleName);

  const statusMap = {};
  const priorityMap = {};
  const categoryMap = {};
  const csatRatingMap = { '5 Stars': 0, '4 Stars': 0, '3 Stars': 0, '2 Stars': 0, '1 Star': 0 };
  
  let slaMetCount = 0;
  let csatSum = 0;
  let csatCount = 0;

  rows.forEach((r) => {
    statusMap[r.StatusName || 'Unknown'] = (statusMap[r.StatusName || 'Unknown'] || 0) + 1;
    priorityMap[r.PriorityName || 'Unknown'] = (priorityMap[r.PriorityName || 'Unknown'] || 0) + 1;
    categoryMap[r.CategoryName || 'Unknown'] = (categoryMap[r.CategoryName || 'Unknown'] || 0) + 1;

    if (!r.SLABreached) {
      slaMetCount++;
    }

    if (r.FeedbackRating !== undefined && r.FeedbackRating !== null) {
      const rating = Number(r.FeedbackRating);
      csatSum += rating;
      csatCount++;
      if (rating === 5) csatRatingMap['5 Stars']++;
      else if (rating === 4) csatRatingMap['4 Stars']++;
      else if (rating === 3) csatRatingMap['3 Stars']++;
      else if (rating === 2) csatRatingMap['2 Stars']++;
      else if (rating === 1) csatRatingMap['1 Star']++;
    }
  });

  const resolvedCount = (statusMap['Resolved'] || 0) + (statusMap['Closed'] || 0);
  const openCount = total - resolvedCount;
  const slaCompliancePct = total > 0 ? ((slaMetCount / total) * 100).toFixed(1) + '%' : '100%';
  const avgCsatScore = csatCount > 0 ? (csatSum / csatCount).toFixed(2) + ' / 5.0' : 'N/A';

  const workbook = new ExcelJS.Workbook();
  const summarySheet = workbook.addWorksheet('Analytics Summary');
  const detailsSheet = workbook.addWorksheet('Ticket Register');

  summarySheet.views = [{ showGridLines: true }];

  // Profile Header Banner
  summarySheet.mergeCells('B2:M2');
  const titleCell = summarySheet.getCell('B2');
  titleCell.value = reportTitle;
  titleCell.font = { name: 'Segoe UI', size: 15, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };

  summarySheet.mergeCells('B3:M3');
  const profileCell = summarySheet.getCell('B3');
  profileCell.value = `Generated for: ${user.employeeName || user.employeeId || 'User'} (${user.roleName || 'HR Team'}) | Generated Date: ${formatDateStr(new Date())} | Scope: Visual Analytics Report`;
  profileCell.font = { name: 'Segoe UI', size: 9, italic: true, color: { argb: 'FF595959' } };
  profileCell.alignment = { vertical: 'middle', horizontal: 'center' };

  // KPI Block Helper
  const applyKpiStyle = (headerRef, valueRef, label, value, color) => {
    const hCell = summarySheet.getCell(headerRef);
    hCell.value = label;
    hCell.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: 'FF595959' } };
    hCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
    hCell.alignment = { horizontal: 'center', vertical: 'middle' };

    const vCell = summarySheet.getCell(valueRef);
    vCell.value = value;
    vCell.font = { name: 'Segoe UI', size: 15, bold: true, color: { argb: color } };
    vCell.alignment = { horizontal: 'center', vertical: 'middle' };

    [hCell, vCell].forEach((cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFD9D9D9' } },
        left: { style: 'thin', color: { argb: 'FFD9D9D9' } },
        bottom: { style: 'thin', color: { argb: 'FFD9D9D9' } },
        right: { style: 'thin', color: { argb: 'FFD9D9D9' } }
      };
    });
  };

  applyKpiStyle('B5', 'B6', 'TOTAL TICKETS', total, 'FF1F4E78');
  applyKpiStyle('E5', 'E6', 'RESOLVED / CLOSED', resolvedCount, 'FF2E7D32');
  applyKpiStyle('H5', 'H6', 'OPEN / PENDING', openCount, 'FFD32F2F');
  applyKpiStyle('K5', 'K6', 'SLA COMPLIANCE', slaCompliancePct, 'FF0284C7');
  applyKpiStyle('M5', 'M6', 'CSAT AVG RATING', avgCsatScore, 'FFEAB308');

  // Breakdown Tables Helper with Visual Progress Meters
  const drawBreakdownTable = (startCol, startRow, title, dataMap) => {
    const headerCell = summarySheet.getCell(`${startCol}${startRow}`);
    headerCell.value = title;
    headerCell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    headerCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
    headerCell.alignment = { horizontal: 'center' };

    const col1Code = startCol.charCodeAt(0);
    const countCol = String.fromCharCode(col1Code + 1);
    const meterCol = String.fromCharCode(col1Code + 2);

    const cCell = summarySheet.getCell(`${countCol}${startRow}`);
    cCell.value = 'Count';
    cCell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
    cCell.alignment = { horizontal: 'center' };

    const mCell = summarySheet.getCell(`${meterCol}${startRow}`);
    mCell.value = 'Visual Progress Share';
    mCell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    mCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
    mCell.alignment = { horizontal: 'center' };

    let rIdx = startRow + 1;
    Object.entries(dataMap).forEach(([key, count]) => {
      const kC = summarySheet.getCell(`${startCol}${rIdx}`);
      const cC = summarySheet.getCell(`${countCol}${rIdx}`);
      const mC = summarySheet.getCell(`${meterCol}${rIdx}`);
      
      const pctNumber = total > 0 ? (count / total) * 100 : 0;
      const meterStr = getVisualDataBar(pctNumber);

      kC.value = key;
      cC.value = count;
      mC.value = meterStr;

      kC.font = { name: 'Segoe UI', size: 9, bold: true };
      cC.font = { name: 'Segoe UI', size: 9 };
      mC.font = { name: 'Consolas', size: 9, bold: true, color: { argb: 'FF1F4E78' } };

      kC.alignment = { horizontal: 'left' };
      cC.alignment = { horizontal: 'center' };
      mC.alignment = { horizontal: 'left' };

      [kC, cC, mC].forEach((cell) => {
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
        };
      });
      rIdx++;
    });
  };

  drawBreakdownTable('B', 9, 'Status Analytics', statusMap);
  drawBreakdownTable('F', 9, 'Priority Urgency Share', priorityMap);
  drawBreakdownTable('J', 9, 'Category Distribution', categoryMap);

  summarySheet.getColumn('B').width = 20;
  summarySheet.getColumn('C').width = 10;
  summarySheet.getColumn('D').width = 22;

  summarySheet.getColumn('F').width = 18;
  summarySheet.getColumn('G').width = 10;
  summarySheet.getColumn('H').width = 22;

  summarySheet.getColumn('J').width = 24;
  summarySheet.getColumn('K').width = 10;
  summarySheet.getColumn('L').width = 22;

  // Details Sheet (Full Zoho Desk Register)
  detailsSheet.columns = [
    { header: 'Ticket Number', key: 'TicketNumber', width: 18 },
    { header: 'Employee Name', key: 'EmployeeName', width: 22 },
    { header: 'Employee ID', key: 'EmployeeID', width: 14 },
    { header: 'Category', key: 'CategoryName', width: 22 },
    { header: 'Subcategory', key: 'SubCategoryName', width: 24 },
    { header: 'Priority', key: 'PriorityName', width: 12 },
    { header: 'Status', key: 'StatusName', width: 14 },
    { header: 'Assigned HR Handler', key: 'AssignedToName', width: 22 },
    { header: 'SLA Status', key: 'SLAStatus', width: 16 },
    { header: 'Created Date', key: 'CreatedDate', width: 20 },
    { header: 'First Response Date', key: 'FirstResponseDate', width: 20 },
    { header: 'Resolution Due', key: 'ResolutionDue', width: 20 },
    { header: 'Resolved Date', key: 'ResolvedDate', width: 20 },
    { header: 'CSAT Rating', key: 'CSATRating', width: 16 },
    { header: 'CSAT Comments', key: 'CSATComments', width: 35 }
  ];

  detailsSheet.addRows(rows.map((r) => ({
    TicketNumber: r.TicketNumber || '',
    EmployeeName: r.EmployeeName || '',
    EmployeeID: r.EmployeeID || '',
    CategoryName: r.CategoryName || '',
    SubCategoryName: r.SubCategoryName || '',
    PriorityName: r.PriorityName || '',
    StatusName: r.StatusName || '',
    AssignedToName: r.AssignedToName || 'Unassigned / Auto',
    SLAStatus: r.SLABreached ? '🚨 SLA Breached' : '✓ SLA Met',
    CreatedDate: formatDateStr(r.CreatedDate),
    FirstResponseDate: formatDateStr(r.FirstResponseDate),
    ResolutionDue: formatDateStr(r.ResolutionDue),
    ResolvedDate: formatDateStr(r.ResolvedDate || r.ClosedDate),
    CSATRating: r.FeedbackRating !== undefined && r.FeedbackRating !== null ? `${r.FeedbackRating} / 5 ★` : '-',
    CSATComments: r.FeedbackComments || '-'
  })));

  // Details Sheet Headers Styling
  const headerRow = detailsSheet.getRow(1);
  headerRow.font = { name: 'Segoe UI', bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
  headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
  headerRow.height = 26;

  // Row borders & zebra striping
  for (let i = 2; i <= detailsSheet.rowCount; i++) {
    const row = detailsSheet.getRow(i);
    row.height = 20;
    if (i % 2 === 0) {
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    }
    row.eachCell((cell) => {
      cell.font = { name: 'Segoe UI', size: 9 };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
      };
    });
  }

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename=hr-ticketing-visual-analytics-${user.roleName || 'export'}.xlsx`);
  await workbook.xlsx.write(res);
  res.end();
});

exports.pdf = asyncHandler(async (req, res) => {
  const rows = await getRows(req);
  const total = rows.length;
  const user = req.user || {};
  const reportTitle = getReportTitle(user.roleName);

  const statusMap = {};
  const priorityMap = {};
  const categoryMap = {};

  let slaMetCount = 0;
  let csatSum = 0;
  let csatCount = 0;

  rows.forEach((r) => {
    statusMap[r.StatusName || 'Unknown'] = (statusMap[r.StatusName || 'Unknown'] || 0) + 1;
    priorityMap[r.PriorityName || 'Unknown'] = (priorityMap[r.PriorityName || 'Unknown'] || 0) + 1;
    categoryMap[r.CategoryName || 'Unknown'] = (categoryMap[r.CategoryName || 'Unknown'] || 0) + 1;

    if (!r.SLABreached) slaMetCount++;
    if (r.FeedbackRating !== undefined && r.FeedbackRating !== null) {
      csatSum += Number(r.FeedbackRating);
      csatCount++;
    }
  });

  const resolvedCount = (statusMap['Resolved'] || 0) + (statusMap['Closed'] || 0);
  const openCount = total - resolvedCount;
  const slaMetPctVal = total > 0 ? Math.round((slaMetCount / total) * 100) : 100;
  const slaCompliancePct = total > 0 ? `${slaMetPctVal}%` : '100%';
  const avgCsatVal = csatCount > 0 ? (csatSum / csatCount).toFixed(1) : null;
  const avgCsatScore = avgCsatVal !== null ? `${avgCsatVal} / 5` : 'N/A';

  const doc = new PDFDocument({ margin: 30, size: 'A4', layout: 'landscape' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=hr-ticketing-visual-analytics-${user.roleName || 'export'}.pdf`);
  doc.pipe(res);

  // Executive Title Banner
  doc.rect(30, 30, 782, 55).fill('#1f4e78');
  doc.fillColor('#ffffff').fontSize(16).text(reportTitle, 45, 42, { bold: true });
  doc.fontSize(8.5).text(`Generated for: ${user.employeeName || user.employeeId || 'User'} (${user.roleName || 'HR Team'}) | Date: ${formatDateStr(new Date())} | Scope: Visual Analytics`, 45, 64);

  // KPI Dashboard Cards
  const kpiY = 95;
  const kpiWidth = 142;
  const kpiGap = 16;

  const drawKpiCard = (x, label, val, color, bg) => {
    doc.roundedRect(x, kpiY, kpiWidth, 50, 4).fill(bg);
    doc.fillColor('#475569').fontSize(7.5).text(label, x + 10, kpiY + 10);
    doc.fillColor(color).fontSize(16).text(String(val), x + 10, kpiY + 24, { bold: true });
  };

  drawKpiCard(30, 'TOTAL TICKETS', total, '#1f4e78', '#f1f5f9');
  drawKpiCard(30 + kpiWidth + kpiGap, 'RESOLVED / CLOSED', resolvedCount, '#2e7d32', '#e8f5e9');
  drawKpiCard(30 + (kpiWidth + kpiGap) * 2, 'OPEN / PENDING', openCount, '#c62828', '#ffebee');
  drawKpiCard(30 + (kpiWidth + kpiGap) * 3, 'SLA COMPLIANCE', slaCompliancePct, '#0284c7', '#e0f2fe');
  drawKpiCard(30 + (kpiWidth + kpiGap) * 4, 'CSAT AVG RATING', avgCsatScore, '#ca8a04', '#fefce8');

  // Vector Donut Ring Gauge Charts for SLA & CSAT
  const gaugeY = 190;

  // 1. SLA Donut Gauge
  doc.save();
  const slaCenterX = 130;
  const gaugeRadius = 26;
  doc.circle(slaCenterX, gaugeY, gaugeRadius).lineWidth(7).stroke('#e2e8f0');
  
  if (slaMetPctVal > 0) {
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (2 * Math.PI * (slaMetPctVal / 100));
    doc.path(describeArc(slaCenterX, gaugeY, gaugeRadius, startAngle, endAngle))
       .lineWidth(7)
       .stroke('#10b981');
  }
  doc.fillColor('#1f4e78').fontSize(11).text(slaCompliancePct, slaCenterX - 30, gaugeY - 6, { width: 60, align: 'center', bold: true });
  doc.fillColor('#475569').fontSize(8).text('SLA Compliance Gauge', slaCenterX - 60, gaugeY + 32, { width: 120, align: 'center' });
  doc.restore();

  // 2. CSAT Donut Gauge
  doc.save();
  const csatCenterX = 530;
  doc.circle(csatCenterX, gaugeY, gaugeRadius).lineWidth(7).stroke('#e2e8f0');
  
  if (avgCsatVal !== null) {
    const pct = Number(avgCsatVal) / 5;
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (2 * Math.PI * Math.min(pct, 1));
    doc.path(describeArc(csatCenterX, gaugeY, gaugeRadius, startAngle, endAngle))
       .lineWidth(7)
       .stroke('#eab308');
  }
  doc.fillColor('#ca8a04').fontSize(11).text(avgCsatVal !== null ? `${avgCsatVal}` : 'N/A', csatCenterX - 30, gaugeY - 6, { width: 60, align: 'center', bold: true });
  doc.fillColor('#475569').fontSize(8).text('CSAT Satisfaction Gauge', csatCenterX - 60, gaugeY + 32, { width: 120, align: 'center' });
  doc.restore();

  // Visual Bar Charts section
  const chartStartY = 265;
  doc.fillColor('#1f4e78').fontSize(11).text('Category Volume Distribution', 30, chartStartY, { bold: true });

  const sortedCategories = Object.entries(categoryMap).sort((a, b) => b[1] - a[1]).slice(0, 5);
  let chartY = chartStartY + 20;
  sortedCategories.forEach(([catName, count]) => {
    const pct = total > 0 ? (count / total) : 0;
    const barWidth = 240 * pct;

    doc.fillColor('#334155').fontSize(8.5).text(catName, 30, chartY, { width: 140 });
    doc.roundedRect(175, chartY - 2, 240, 9, 3).fill('#e2e8f0');
    if (barWidth > 0) doc.roundedRect(175, chartY - 2, barWidth, 9, 3).fill('#1f4e78');
    doc.fillColor('#334155').fontSize(8.5).text(`${count} (${Math.round(pct * 100)}%)`, 425, chartY);
    chartY += 18;
  });

  // Status Breakdown Chart
  doc.fillColor('#1f4e78').fontSize(11).text('Status Analytics & Volume', 460, chartStartY, { bold: true });
  let statusY = chartStartY + 20;
  Object.entries(statusMap).forEach(([statusName, count]) => {
    const pct = total > 0 ? (count / total) : 0;
    const barWidth = 220 * pct;

    doc.fillColor('#334155').fontSize(8.5).text(statusName, 460, statusY, { width: 120 });
    doc.roundedRect(585, statusY - 2, 220, 9, 3).fill('#e2e8f0');
    if (barWidth > 0) {
      let color = '#475569';
      if (['Resolved', 'Closed'].includes(statusName)) color = '#2e7d32';
      else if (['Open', 'Reopened'].includes(statusName)) color = '#c62828';
      else if (['Assigned', 'In Progress'].includes(statusName)) color = '#d97706';
      doc.roundedRect(585, statusY - 2, barWidth, 9, 3).fill(color);
    }
    doc.fillColor('#334155').fontSize(8.5).text(`${count} (${Math.round(pct * 100)}%)`, 810, statusY);
    statusY += 18;
  });

  // Ticket Register Section (Page 2)
  doc.addPage();
  doc.fillColor('#1f4e78').fontSize(13).text('Detailed Operations Ticket Register', 30, 30, { bold: true });

  let tableY = 52;
  
  const drawHeaders = (y) => {
    doc.rect(30, y, 782, 18).fill('#1f4e78');
    doc.fillColor('#ffffff').fontSize(7.5);
    doc.text('Ticket #', 35, y + 5, { width: 70 });
    doc.text('Employee Name', 110, y + 5, { width: 100 });
    doc.text('Category', 215, y + 5, { width: 100 });
    doc.text('Priority', 320, y + 5, { width: 45 });
    doc.text('Status', 370, y + 5, { width: 60 });
    doc.text('Assigned Handler', 435, y + 5, { width: 100 });
    doc.text('Created Date', 540, y + 5, { width: 85 });
    doc.text('Resolution Due', 630, y + 5, { width: 85 });
    doc.text('CSAT Rating', 720, y + 5, { width: 85 });
  };

  drawHeaders(tableY);
  tableY += 18;

  rows.slice(0, 500).forEach((r) => {
    if (tableY > 540) {
      doc.addPage();
      tableY = 30;
      drawHeaders(tableY);
      tableY += 18;
    }

    if (Math.floor(tableY / 18) % 2 === 0) {
      doc.rect(30, tableY, 782, 18).fill('#f8fafc');
    }

    const csatText = r.FeedbackRating !== undefined && r.FeedbackRating !== null ? `${r.FeedbackRating}/5 ★` : '-';

    doc.fillColor('#334155').fontSize(7);
    doc.text(r.TicketNumber || '', 35, tableY + 4, { width: 70 });
    doc.text(r.EmployeeName || '', 110, tableY + 4, { width: 100 });
    doc.text(r.CategoryName || '', 215, tableY + 4, { width: 100 });
    doc.text(r.PriorityName || '', 320, tableY + 4, { width: 45 });
    doc.text(r.StatusName || '', 370, tableY + 4, { width: 60 });
    doc.text(r.AssignedToName || 'Unassigned', 435, tableY + 4, { width: 100 });
    doc.text(formatDateStr(r.CreatedDate), 540, tableY + 4, { width: 85 });
    doc.text(formatDateStr(r.ResolutionDue), 630, tableY + 4, { width: 85 });
    doc.text(csatText, 720, tableY + 4, { width: 85 });

    tableY += 18;
  });

  doc.end();
});
