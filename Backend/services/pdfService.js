const fs = require('fs');
const path = require('path');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');

const LOGO_PATH = path.join(__dirname, '..', 'assets', 'bharath-vibes-logo.jpg');

async function embedBrandLogo(pdfDoc) {
  try {
    if (!fs.existsSync(LOGO_PATH)) return null;
    const bytes = fs.readFileSync(LOGO_PATH);
    return await pdfDoc.embedJpg(bytes);
  } catch {
    return null;
  }
}

const SAFFRON = rgb(1, 0.6, 0.2);
const WHITE = rgb(1, 1, 1);
const GREEN = rgb(0.075, 0.533, 0.031);
const NAVY = rgb(0, 0, 0.5);
const SLATE = rgb(0.35, 0.4, 0.5);

/**
 * Draws the Tiranga horizontal banner along the top or bottom of a PDF page.
 */
function drawTirangaBand(page, y, height, width) {
  const third = width / 3;
  page.drawRectangle({ x: 0, y, width: third, height, color: SAFFRON });
  page.drawRectangle({ x: third, y, width: third, height, color: WHITE });
  page.drawRectangle({ x: third * 2, y, width: width - third * 2, height, color: GREEN });
}

/**
 * Generates a landscape Course Completion / Achievement Certificate PDF.
 */
async function generateCompletionCertificatePdf({
  studentName,
  courseTitle,
  program,
  teacherName,
  completedLessons,
  totalLessons,
  completedAt
}) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([792, 560]); // Landscape
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const isMastery = totalLessons > 0 && completedLessons >= totalLessons;
  const heading = isMastery ? 'CERTIFICATE OF COMPLETION' : 'CERTIFICATE OF ACHIEVEMENT';
  const brandLogo = await embedBrandLogo(pdfDoc);

  // Background & Border
  page.drawRectangle({ x: 0, y: 0, width: 792, height: 560, color: rgb(0.995, 0.99, 0.98) });
  drawTirangaBand(page, 546, 14, 792);
  drawTirangaBand(page, 0, 14, 792);

  page.drawRectangle({
    x: 28,
    y: 28,
    width: 736,
    height: 504,
    borderColor: NAVY,
    borderWidth: 2
  });
  page.drawRectangle({
    x: 36,
    y: 36,
    width: 720,
    height: 488,
    borderColor: SAFFRON,
    borderWidth: 1
  });

  // Brand + Heading
  if (brandLogo) {
    const dims = brandLogo.scale(0.11);
    page.drawImage(brandLogo, { x: 605, y: 432, width: dims.width, height: dims.height });
  }
  page.drawText('BHARATH VIBES ACADEMY', { x: 64, y: 472, size: 13, font: fontBold, color: GREEN });
  page.drawText(heading, { x: 64, y: 424, size: 30, font: fontBold, color: NAVY });
  page.drawLine({ start: { x: 64, y: 410 }, end: { x: 430, y: 410 }, thickness: 3, color: SAFFRON });

  page.drawText('This certificate is proudly presented to', { x: 64, y: 362, size: 14, font: fontRegular, color: SLATE });
  page.drawText(studentName || 'Young Explorer', { x: 64, y: 314, size: 34, font: fontBold, color: NAVY });

  page.drawText('for demonstrating dedication and completing modules in', {
    x: 64,
    y: 268,
    size: 13,
    font: fontRegular,
    color: SLATE
  });
  page.drawText(courseTitle || 'Bharath Vibes Course', { x: 64, y: 234, size: 22, font: fontBold, color: GREEN });
  page.drawText(
    `Program: ${program || 'General'}   |   Progress: ${completedLessons}/${totalLessons} Lessons`,
    { x: 64, y: 204, size: 11, font: fontRegular, color: SLATE }
  );

  // Seal badge on right
  page.drawCircle({ x: 655, y: 270, size: 58, color: rgb(0.95, 0.96, 1), borderColor: NAVY, borderWidth: 3 });
  page.drawCircle({ x: 655, y: 270, size: 48, borderColor: SAFFRON, borderWidth: 1.5 });
  page.drawText('BHARATH', { x: 625, y: 278, size: 11, font: fontBold, color: NAVY });
  page.drawText('VIBES', { x: 635, y: 262, size: 12, font: fontBold, color: SAFFRON });
  page.drawText('VERIFIED', { x: 630, y: 246, size: 9, font: fontBold, color: GREEN });

  // Footer signatures
  const dateText = (completedAt ? new Date(completedAt) : new Date()).toDateString();
  page.drawLine({ start: { x: 64, y: 110 }, end: { x: 250, y: 110 }, thickness: 1, color: NAVY });
  page.drawText(teacherName || 'Lead Instructor', { x: 64, y: 92, size: 12, font: fontBold, color: NAVY });
  page.drawText('Course Educator', { x: 64, y: 76, size: 10, font: fontRegular, color: SLATE });

  page.drawLine({ start: { x: 340, y: 110 }, end: { x: 520, y: 110 }, thickness: 1, color: NAVY });
  page.drawText(dateText, { x: 340, y: 92, size: 12, font: fontBold, color: NAVY });
  page.drawText('Date Issued', { x: 340, y: 76, size: 10, font: fontRegular, color: SLATE });

  return await pdfDoc.save();
}

/**
 * Generates a Parent Gradebook Report Card PDF.
 */
async function generateGradebookReportPdf({ studentName, parentName, grades, avgScore, passCount }) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 842]); // Portrait A4
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  drawTirangaBand(page, 828, 14, 595);
  drawTirangaBand(page, 0, 10, 595);

  const reportLogo = await embedBrandLogo(pdfDoc);
  if (reportLogo) {
    const dims = reportLogo.scale(0.085);
    page.drawImage(reportLogo, { x: 460, y: 758, width: dims.width, height: dims.height });
  }
  page.drawText('Bharath Vibes LMS', { x: 40, y: 785, size: 22, font: fontBold, color: NAVY });
  page.drawText('Official Academic Gradebook Report Card', { x: 40, y: 765, size: 12, font: fontRegular, color: SLATE });

  page.drawLine({ start: { x: 40, y: 748 }, end: { x: 555, y: 748 }, thickness: 1.5, color: SAFFRON });

  // Student Summary Box
  page.drawRectangle({
    x: 40,
    y: 660,
    width: 515,
    height: 74,
    color: rgb(0.98, 0.985, 1),
    borderColor: NAVY,
    borderWidth: 0.7
  });
  page.drawText(`Student: ${studentName || 'Learner'}`, { x: 56, y: 708, size: 13, font: fontBold, color: NAVY });
  page.drawText(`Parent / Guardian: ${parentName || 'Parent'}`, { x: 56, y: 688, size: 10, font: fontRegular, color: SLATE });
  page.drawText(`Generated: ${new Date().toDateString()}`, { x: 56, y: 672, size: 9, font: fontRegular, color: SLATE });

  page.drawText(`Average Score: ${avgScore}%`, { x: 385, y: 705, size: 13, font: fontBold, color: GREEN });
  page.drawText(`Passed Assessments: ${passCount}/${grades.length}`, { x: 385, y: 685, size: 10, font: fontBold, color: NAVY });

  // Table header
  let y = 626;
  page.drawRectangle({ x: 40, y: y - 6, width: 515, height: 24, color: NAVY });
  page.drawText('COURSE / ASSESSMENT', { x: 50, y, size: 9, font: fontBold, color: WHITE });
  page.drawText('SCORE', { x: 360, y, size: 9, font: fontBold, color: WHITE });
  page.drawText('STATUS', { x: 445, y, size: 9, font: fontBold, color: WHITE });
  y -= 28;

  if (!grades.length) {
    page.drawText('No assessment submissions recorded yet.', { x: 50, y, size: 11, font: fontRegular, color: SLATE });
  } else {
    for (const item of grades.slice(0, 18)) {
      if (y < 70) break;
      const isPending = item.score === null || item.score === undefined;
      const passed = !isPending && item.score >= (item.passScore || 60);
      const statusText = isPending ? 'PENDING' : passed ? 'PASS' : 'RETRY';
      const statusColor = isPending ? SAFFRON : passed ? GREEN : SAFFRON;

      const title = `${item.course || 'Course'} — ${item.assessmentTitle || 'Quiz'}`.slice(0, 52);
      page.drawText(title, { x: 50, y, size: 10, font: fontBold, color: NAVY });
      page.drawText(isPending ? '—' : `${item.score}%`, { x: 365, y, size: 10, font: fontBold, color: NAVY });
      page.drawText(statusText, { x: 445, y, size: 9, font: fontBold, color: statusColor });

      if (item.rubricFeedback) {
        y -= 14;
        page.drawText(`Feedback: ${String(item.rubricFeedback).slice(0, 75)}`, {
          x: 56,
          y,
          size: 8.5,
          font: fontRegular,
          color: SLATE
        });
      }

      y -= 10;
      page.drawLine({ start: { x: 40, y }, end: { x: 555, y }, thickness: 0.5, color: rgb(0.9, 0.92, 0.96) });
      y -= 16;
    }
  }

  return await pdfDoc.save();
}

module.exports = {
  generateCompletionCertificatePdf,
  generateGradebookReportPdf
};
