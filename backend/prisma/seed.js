require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const INDUSTRIES = ['Technology', 'Healthcare', 'Finance', 'Retail', 'Manufacturing', 'Education', 'Real Estate'];
const COMPANY_SIZES = ['1-10', '11-50', '51-200', '201-1000', '1000+'];
const SOURCES = ['WEBSITE', 'REFERRAL', 'COLD_CALL', 'EMAIL_CAMPAIGN', 'SOCIAL_MEDIA', 'TRADE_SHOW'];
const STAGES = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'];
const COMPANIES = ['TechNova', 'HealthPlus', 'FinEdge', 'RetailPro', 'Manufact Corp', 'EduLearn', 'PropTech', 'CloudSoft', 'DataDrive', 'SecureNet'];

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function rand(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

async function main() {
  console.log('🌱 Seeding அறம் AI database (Supabase Postgres)...');

  // Cleanup
  await prisma.chatMessage.deleteMany();
  await prisma.chatSession.deleteMany();
  await prisma.documentChunk.deleteMany();
  await prisma.knowledgeDocument.deleteMany();
  await prisma.email.deleteMany();
  await prisma.meetingAttendee.deleteMany();
  await prisma.meeting.deleteMany();
  await prisma.ticketMessage.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.activity.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();

  // ─── Users ───────────────────────────────────────────────────────────────────
  const hash = await bcrypt.hash('password123', 12);

  const admin = await prisma.user.create({
    data: { email: 'admin@aicrm.com', passwordHash: hash, firstName: 'Alex', lastName: 'Morgan', role: 'ADMIN' },
  });
  const manager = await prisma.user.create({
    data: { email: 'manager@aicrm.com', passwordHash: hash, firstName: 'Sarah', lastName: 'Chen', role: 'SALES_MANAGER' },
  });
  const emp1 = await prisma.user.create({
    data: { email: 'john@aicrm.com', passwordHash: hash, firstName: 'John', lastName: 'Davis', role: 'SALES_EMPLOYEE' },
  });
  const emp2 = await prisma.user.create({
    data: { email: 'emma@aicrm.com', passwordHash: hash, firstName: 'Emma', lastName: 'Wilson', role: 'SALES_EMPLOYEE' },
  });
  const support = await prisma.user.create({
    data: { email: 'support@aicrm.com', passwordHash: hash, firstName: 'Mike', lastName: 'Johnson', role: 'SUPPORT' },
  });

  const users = [manager, emp1, emp2];

  console.log('✅ Users created');

  // ─── Customers ────────────────────────────────────────────────────────────────
  const customers = await Promise.all(
    Array.from({ length: 20 }, (_, i) => {
      const company = COMPANIES[i % COMPANIES.length];
      return prisma.customer.create({
        data: {
          name: `${['James', 'Olivia', 'Liam', 'Ava', 'Noah', 'Isabella', 'William', 'Sophia', 'Benjamin', 'Mia'][i % 10]} ${['Smith', 'Johnson', 'Brown', 'Taylor', 'Anderson', 'Thomas', 'Jackson', 'White', 'Harris', 'Martin'][i % 10]}`,
          email: `customer${i + 1}@${company.toLowerCase().replace(' ', '')}.com`,
          phone: `+1-555-${String(rand(1000, 9999)).padStart(4, '0')}-${String(rand(1000, 9999)).padStart(4, '0')}`,
          company,
          industry: pick(INDUSTRIES),
          churnRisk: pick(['LOW', 'LOW', 'MEDIUM', 'HIGH']),
          churnScore: rand(5, 90),
          lastContact: new Date(Date.now() - rand(1, 60) * 24 * 60 * 60 * 1000),
        },
      });
    })
  );

  console.log('✅ Customers created');

  // ─── Leads ────────────────────────────────────────────────────────────────────
  const firstNames = ['Michael', 'Jennifer', 'David', 'Amanda', 'Christopher', 'Jessica', 'Matthew', 'Ashley', 'Joshua', 'Samantha', 'Andrew', 'Brittany', 'Daniel', 'Elizabeth', 'Ryan', 'Megan', 'Tyler', 'Nicole', 'Kevin', 'Rachel', 'Brandon', 'Lauren', 'Eric', 'Chelsea', 'Justin'];
  const lastNames = ['Roberts', 'Clark', 'Lewis', 'Walker', 'Hall', 'Allen', 'Young', 'Hernandez', 'King', 'Wright', 'Lopez', 'Hill', 'Scott', 'Green', 'Adams', 'Baker', 'Nelson', 'Carter', 'Mitchell', 'Perez'];

  const leads = await Promise.all(
    Array.from({ length: 50 }, (_, i) => {
      const fn = firstNames[i % firstNames.length];
      const ln = lastNames[i % lastNames.length];
      const company = COMPANIES[i % COMPANIES.length];
      const stage = pick(STAGES);
      const owner = pick(users);
      return prisma.lead.create({
        data: {
          title: `${fn} ${ln} - ${company}`,
          firstName: fn, lastName: ln,
          email: `${fn.toLowerCase()}.${ln.toLowerCase()}@${company.toLowerCase().replace(/\s/g, '')}.io`,
          phone: `+1-555-${rand(1000, 9999)}-${rand(1000, 9999)}`,
          company, industry: pick(INDUSTRIES),
          companySize: pick(COMPANY_SIZES),
          source: pick(SOURCES),
          stage,
          value: rand(5000, 150000),
          aiScore: rand(30, 95),
          aiScoreLabel: rand(0, 1) ? 'High Potential' : 'Medium Potential',
          ownerId: owner.id,
          customerId: i < 20 ? customers[i].id : null,
          lastContactAt: new Date(Date.now() - rand(1, 30) * 24 * 60 * 60 * 1000),
          closedAt: (stage === 'WON' || stage === 'LOST') ? new Date() : null,
        },
      });
    })
  );

  console.log('✅ Leads created');

  // ─── Tickets ──────────────────────────────────────────────────────────────────
  const subjects = [
    'Cannot access my account', 'Invoice is incorrect', 'Feature not working as expected',
    'Integration with Salesforce failing', 'Need to upgrade my plan', 'Data export not working',
    'Performance issues on dashboard', 'Missing data after migration', 'API rate limit exceeded',
    'Request for refund', 'Two-factor authentication issue', 'Report generation error',
  ];

  const descriptions = [
    'I have been trying to log in for the past 2 hours but keep getting an error.',
    'The invoice I received shows a higher amount than what was agreed upon in the contract.',
    'The bulk email feature is not sending emails to all recipients as expected.',
    'Our Salesforce integration stopped working after your latest update.',
    'We need to upgrade to the enterprise plan. Please provide pricing options.',
    'When I try to export data to CSV, the file comes out empty.',
    'The analytics dashboard is taking over 30 seconds to load.',
    'Several customer records seem to have disappeared after the migration.',
    'We are getting 429 errors on your API despite being within our rate limits.',
    'We would like to request a refund for the last billing cycle.',
  ];

  await Promise.all(
    Array.from({ length: 30 }, (_, i) =>
      prisma.ticket.create({
        data: {
          subject: subjects[i % subjects.length],
          description: descriptions[i % descriptions.length],
          status: pick(['OPEN', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'WAITING_ON_CUSTOMER']),
          priority: pick(['LOW', 'MEDIUM', 'MEDIUM', 'HIGH', 'URGENT']),
          category: pick(['BILLING', 'TECHNICAL', 'GENERAL', 'BUG_REPORT', 'FEATURE_REQUEST']),
          sentiment: pick(['POSITIVE', 'NEUTRAL', 'NEUTRAL', 'NEGATIVE']),
          sentimentScore: +((Math.random() * 0.4 + 0.5).toFixed(2)),
          customerId: customers[i % customers.length].id,
          assigneeId: support.id,
        },
      })
    )
  );

  console.log('✅ Tickets created');

  // ─── Meetings ─────────────────────────────────────────────────────────────────
  const meetingTitles = [
    'Product Demo Call', 'Quarterly Business Review', 'Contract Negotiation',
    'Onboarding Session', 'Discovery Call', 'Follow-up Meeting', 'Technical Deep Dive',
  ];

  await Promise.all(
    Array.from({ length: 15 }, (_, i) => {
      const start = new Date(Date.now() + rand(-7, 14) * 24 * 60 * 60 * 1000);
      start.setHours(rand(9, 17), 0, 0, 0);
      const end = new Date(start.getTime() + rand(30, 90) * 60 * 1000);
      return prisma.meeting.create({
        data: {
          title: meetingTitles[i % meetingTitles.length],
          description: 'Discuss project requirements and next steps.',
          startTime: start, endTime: end,
          status: start < new Date() ? 'COMPLETED' : 'SCHEDULED',
          leadId: leads[i % leads.length].id,
          attendees: { create: [{ userId: pick(users).id }] },
        },
      });
    })
  );

  console.log('✅ Meetings created');

  console.log('\n🎉 அறம் AI database seeded successfully!\n');
  console.log('📋 Demo Accounts:');
  console.log('  Admin:   admin@aicrm.com / password123');
  console.log('  Manager: manager@aicrm.com / password123');
  console.log('  Sales:   john@aicrm.com / password123');
  console.log('  Sales:   emma@aicrm.com / password123');
  console.log('  Support: support@aicrm.com / password123');
}

main()
  .catch((err) => {
    console.error('❌ Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
