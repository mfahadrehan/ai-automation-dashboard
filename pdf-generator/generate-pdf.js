/**
 * generate-pdf.js
 *
 * Generates a PDF report containing 3 job samples, each with their
 * associated product, blog article, and service offering.
 *
 * Usage:  node generate-pdf.js
 * Output: upwork-report.pdf  (or PDF_OUTPUT_PATH from .env)
 */

import PDFDocument from 'pdfkit';
import pg          from 'pg';
import fs          from 'fs';
import path        from 'path';
import dotenv      from 'dotenv';

dotenv.config();

const { Pool } = pg;

// ── DB Setup ───────────────────────────────────────────────────────────────

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

// ── Data Fetching ──────────────────────────────────────────────────────────

async function getJobsWithRelated(count = 3) {
  const jobsRes = await pool.query(
    `SELECT * FROM jobs_selected ORDER BY created_at DESC LIMIT $1`,
    [count]
  );
  const jobs = jobsRes.rows;

  const enriched = [];
  for (const job of jobs) {
    const [products, blogs, services] = await Promise.all([
      pool.query(`SELECT * FROM product  WHERE job_id = $1 LIMIT 1`, [job.job_id]),
      pool.query(`SELECT * FROM blog     WHERE job_id = $1 LIMIT 1`, [job.job_id]),
      pool.query(`SELECT * FROM services WHERE job_id = $1 LIMIT 1`, [job.job_id]),
    ]);
    enriched.push({
      job,
      product : products.rows[0]  || null,
      blog    : blogs.rows[0]     || null,
      service : services.rows[0]  || null,
    });
  }
  return enriched;
}

// ── PDF Helpers ────────────────────────────────────────────────────────────

const COLORS = {
  primary   : '#6c63ff',
  accent    : '#00d4aa',
  dark      : '#1a1d27',
  text      : '#2d3748',
  muted     : '#718096',
  lightBg   : '#f7f8fc',
  border    : '#e2e8f0',
  white     : '#ffffff',
};

function drawHorizontalLine(doc, y, color = COLORS.border) {
  doc.save()
     .strokeColor(color)
     .lineWidth(0.5)
     .moveTo(50, y)
     .lineTo(545, y)
     .stroke()
     .restore();
}

function sectionHeader(doc, text, color = COLORS.primary) {
  doc.save()
     .rect(50, doc.y, 495, 24)
     .fill(color)
     .restore()
     .fillColor(COLORS.white)
     .fontSize(10)
     .font('Helvetica-Bold')
     .text(text, 58, doc.y - 18, { continued: false })
     .moveDown(0.3);
}

function labelValue(doc, label, value, maxValueLen = 900) {
  if (!value) return;
  const display = String(value).length > maxValueLen
    ? String(value).substring(0, maxValueLen) + '…'
    : String(value);

  doc.fillColor(COLORS.muted)
     .font('Helvetica-Bold')
     .fontSize(9)
     .text(label + '  ', { continued: true })
     .fillColor(COLORS.text)
     .font('Helvetica')
     .text(display, { lineGap: 2 });
}

// ── Cover Page ─────────────────────────────────────────────────────────────

function addCoverPage(doc, jobCount) {
  // Background header band
  doc.save()
     .rect(0, 0, 595, 200)
     .fill(COLORS.dark)
     .restore();

  // Logo / title
  doc.fillColor(COLORS.white)
     .font('Helvetica-Bold')
     .fontSize(28)
     .text('⚡ BitBash', 50, 70, { align: 'center' });

  doc.fillColor('#a5b4fc')
     .font('Helvetica')
     .fontSize(13)
     .text('Upwork Job Intelligence Report', 50, 108, { align: 'center' });

  doc.fillColor(COLORS.accent)
     .fontSize(10)
     .text(`Generated: ${new Date().toLocaleString()}`, 50, 132, { align: 'center' });

  // Summary box
  doc.save()
     .roundedRect(150, 160, 295, 60, 8)
     .fill(COLORS.primary)
     .restore()
     .fillColor(COLORS.white)
     .font('Helvetica-Bold')
     .fontSize(22)
     .text(jobCount.toString(), 150, 170, { width: 295, align: 'center' })
     .fontSize(10)
     .font('Helvetica')
     .text('Viable Jobs Included', 150, 196, { width: 295, align: 'center' });

  // Description
  doc.fillColor(COLORS.text)
     .font('Helvetica')
     .fontSize(10)
     .text(
       'This report contains a sample of Upwork jobs that passed viability analysis, '
       + 'together with AI-generated product concepts, blog articles, and service offerings '
       + 'derived from each job opportunity.',
       50, 250, { width: 495, align: 'center', lineGap: 3 }
     );
}

// ── Job Page ───────────────────────────────────────────────────────────────

function addJobPage(doc, data, index) {
  const { job, product, blog, service } = data;

  doc.addPage();

  // ── Job header ──
  doc.save()
     .rect(50, 50, 495, 36)
     .fill(COLORS.dark)
     .restore()
     .fillColor(COLORS.white)
     .font('Helvetica-Bold')
     .fontSize(12)
     .text(`JOB ${index}  ·  ${job.title || 'Untitled'}`, 60, 60, {
       width: 475, ellipsis: true,
     });

  doc.moveDown(0.5);

  // ── Job details ──
  sectionHeader(doc, '📋  JOB DETAILS', COLORS.dark);
  doc.moveDown(0.4);

  labelValue(doc, 'Job ID:',    job.job_id);
  labelValue(doc, 'Budget:',    job.budget ? `$${job.budget}` : 'Not specified');
  labelValue(doc, 'Posted:',    job.created_at ? new Date(job.created_at).toLocaleDateString() : '');
  labelValue(doc, 'Description:', job.description, 600);

  doc.moveDown(0.8);
  drawHorizontalLine(doc, doc.y);
  doc.moveDown(0.6);

  // ── Product ──
  sectionHeader(doc, '📦  PRODUCT CONCEPT', '#3b82f6');
  doc.moveDown(0.4);

  if (product) {
    labelValue(doc, 'Name:',        product.name);
    labelValue(doc, 'Description:', product.description, 500);
  } else {
    doc.fillColor(COLORS.muted).font('Helvetica').fontSize(9).text('No product generated yet.');
  }

  doc.moveDown(0.8);
  drawHorizontalLine(doc, doc.y);
  doc.moveDown(0.6);

  // ── Blog ──
  sectionHeader(doc, '📝  BLOG ARTICLE', '#10b981');
  doc.moveDown(0.4);

  if (blog) {
    labelValue(doc, 'Title:',   blog.title);
    labelValue(doc, 'Content:', blog.content, 700);
  } else {
    doc.fillColor(COLORS.muted).font('Helvetica').fontSize(9).text('No blog generated yet.');
  }

  doc.moveDown(0.8);
  drawHorizontalLine(doc, doc.y);
  doc.moveDown(0.6);

  // ── Service ──
  sectionHeader(doc, '🛠️  SERVICE OFFERING', '#f59e0b');
  doc.moveDown(0.4);

  if (service) {
    labelValue(doc, 'Name:',        service.name);
    labelValue(doc, 'Description:', service.description, 500);
  } else {
    doc.fillColor(COLORS.muted).font('Helvetica').fontSize(9).text('No service generated yet.');
  }

  // ── Page footer ──
  doc.save()
     .rect(0, 772, 595, 20)
     .fill(COLORS.lightBg)
     .restore()
     .fillColor(COLORS.muted)
     .font('Helvetica')
     .fontSize(8)
     .text(`BitBash · Upwork Job Intelligence Report · Job ${index} of 3`, 50, 776, {
       width: 495, align: 'center',
     });
}

// ── Main ───────────────────────────────────────────────────────────────────

async function generatePDF() {
  console.log('📄 Fetching job data from database…');

  let jobs;
  try {
    jobs = await getJobsWithRelated(3);
  } catch (err) {
    console.error(`❌ DB error: ${err.message}`);
    process.exit(1);
  } finally {
    await pool.end();
  }

  if (jobs.length === 0) {
    console.error('❌ No jobs found in jobs_selected table. Run the main system first.');
    process.exit(1);
  }

  console.log(`✅ Found ${jobs.length} job(s). Generating PDF…`);

  const outputPath = process.env.PDF_OUTPUT_PATH || path.join(process.cwd(), 'upwork-report.pdf');
  const doc        = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
  const stream     = fs.createWriteStream(outputPath);

  doc.pipe(stream);

  // Cover page
  addCoverPage(doc, jobs.length);

  // One page per job
  jobs.forEach((data, i) => addJobPage(doc, data, i + 1));

  // Table of Contents (page numbers injected after buffering)
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    // page number bottom-right (skip cover page)
    if (i > 0) {
      doc.save()
         .fillColor(COLORS.muted)
         .font('Helvetica')
         .fontSize(8)
         .text(`Page ${i} of ${range.count - 1}`, 50, 782, { width: 495, align: 'right' })
         .restore();
    }
  }

  doc.end();

  await new Promise((resolve, reject) => {
    stream.on('finish', resolve);
    stream.on('error', reject);
  });

  console.log(`\n✅ PDF generated: ${outputPath}`);
  console.log(`   Size: ${(fs.statSync(outputPath).size / 1024).toFixed(1)} KB`);
}

generatePDF().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
