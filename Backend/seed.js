const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User');
const Course = require('./models/Course');
const Cohort = require('./models/Cohort');
const Progress = require('./models/Progress');
const Invoice = require('./models/Invoice');

async function seedDatabase() {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/lumina_academy';
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri);
    }
    console.log('Connected to MongoDB for seeding check...');

    // 1. Seed Teacher
    let teacher = await User.findOne({ email: 'demoteacher@lumina.com' });
    const hashedPassword = await bcrypt.hash('password123', 10);
    if (!teacher) {
      teacher = await User.create({
        name: 'Demo Teacher',
        email: 'demoteacher@lumina.com',
        password: hashedPassword,
        role: 'teacher'
      });
      console.log('Created Demo Teacher:', teacher.email);
    }

    // 1b. Seed Admin
    let adminUser = await User.findOne({ email: 'demoadmin@lumina.com' });
    if (!adminUser) {
      adminUser = await User.create({
        name: 'Platform Admin',
        email: 'demoadmin@lumina.com',
        password: hashedPassword,
        role: 'admin'
      });
      console.log('Created Demo Admin:', adminUser.email);
    }

    // 2. Seed Parent
    let parent = await User.findOne({ email: 'demoparent@lumina.com' });
    if (!parent) {
      parent = await User.create({
        name: 'Demo Parent',
        email: 'demoparent@lumina.com',
        password: hashedPassword,
        role: 'parent',
        children: [],
        subscription: {
          planId: 'family',
          billingCycle: 'monthly',
          status: 'active',
          provider: 'sandbox',
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        }
      });
      console.log('Created Demo Parent:', parent.email);
    }

    // Seed an initial invoice for Demo Parent if none exist
    const existingInvoices = await Invoice.countDocuments({ user: parent._id });
    if (existingInvoices === 0) {
      await Invoice.create({
        user: parent._id,
        invoiceNumber: `INV-${new Date().getFullYear()}-1001`,
        planId: 'family',
        planName: 'Family Pro (Monthly)',
        billingCycle: 'monthly',
        amountCents: 2900,
        provider: 'sandbox',
        providerSessionId: 'sbx_seed_initial',
        status: 'paid',
        paidAt: new Date()
      });
    }

    // 3. Seed Kid
    let kid = await User.findOne({ email: 'demokid@lumina.com' });
    if (!kid) {
      kid = await User.create({
        name: 'Demo Kid',
        email: 'demokid@lumina.com',
        password: hashedPassword,
        role: 'kid',
        parentId: parent._id,
        gamification: {
          stars: 12,
          xp: 280,
          avatarUrl: '/avatars/default.png',
          badges: ['first_step', 'quiz_ace', 'curious_mind']
        },
        parentalControls: {
          dailyTimeLimitMinutes: 90,
          lockAfterHour: '21:00'
        }
      });
      console.log('Created Demo Kid:', kid.email);

      // Link kid to parent
      await User.findByIdAndUpdate(parent._id, { $addToSet: { children: kid._id } });
    }

    // 4. Seed Course if none exist
    let course = await Course.findOne({ teacher: teacher._id });
    if (!course) {
      course = await Course.create({
        program: 'Space & Astronomy',
        title: 'Solar System Explorer',
        description: 'Explore the planets, moons, and stars in an interactive journey through the cosmos.',
        level: 'beginner',
        teacher: teacher._id,
        isPublished: true,
        modules: [
          {
            title: 'Module 1: Inner Planets',
            order: 1,
            lessons: [
              {
                title: 'The Sun and Mercury',
                order: 1,
                contentType: 'video',
                videoUrl: 'https://www.youtube.com/embed/libK36561_0',
                durationMinutes: 15,
                isPublished: true,
                assessments: [
                  {
                    title: 'Mercury Quick Quiz',
                    type: 'quiz',
                    passScore: 60,
                    timeLimitMinutes: 10,
                    questions: [
                      {
                        prompt: 'Which planet is closest to the Sun?',
                        type: 'mcq',
                        options: ['Venus', 'Mercury', 'Earth', 'Mars'],
                        correctAnswer: 'Mercury'
                      },
                      {
                        prompt: 'The Sun is a star, not a planet.',
                        type: 'true_false',
                        options: ['True', 'False'],
                        correctAnswer: 'True'
                      }
                    ]
                  }
                ]
              },
              {
                title: 'Venus: The Burning Planet',
                order: 2,
                contentType: 'text',
                durationMinutes: 12,
                isPublished: true,
                assessments: []
              }
            ]
          },
          {
            title: 'Module 2: The Gas Giants',
            order: 2,
            lessons: [
              {
                title: 'Jupiter and Its Great Red Spot',
                order: 1,
                contentType: 'interactive',
                durationMinutes: 20,
                isPublished: true,
                assessments: [
                  {
                    title: 'Jupiter Trivia',
                    type: 'quiz',
                    passScore: 70,
                    timeLimitMinutes: 10,
                    questions: [
                      {
                        prompt: 'What is the largest planet in our solar system?',
                        type: 'mcq',
                        options: ['Saturn', 'Jupiter', 'Neptune', 'Uranus'],
                        correctAnswer: 'Jupiter'
                      }
                    ]
                  }
                ]
              }
            ]
          }
        ]
      });
      console.log('Created Seed Course:', course.title);
    }

    // 5. Seed Cohort
    let cohort = await Cohort.findOne({ teacher: teacher._id });
    if (!cohort) {
      cohort = await Cohort.create({
        name: 'Cosmic Explorers Batch A',
        course: course._id,
        teacher: teacher._id,
        students: [kid._id],
        startDate: new Date(),
        liveSessions: [
          {
            title: 'Live Q&A: Mysteries of the Black Holes',
            platform: 'meet',
            joinUrl: 'https://meet.google.com/new',
            scheduledAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
          }
        ]
      });
      console.log('Created Seed Cohort:', cohort.name);
      await Course.findByIdAndUpdate(course._id, { cohort: cohort._id });
    }

    // 6. Seed Progress for Kid
    let progress = await Progress.findOne({ student: kid._id, course: course._id });
    if (!progress) {
      const firstAssessment = course.modules[0].lessons[0].assessments[0];
      progress = await Progress.create({
        student: kid._id,
        course: course._id,
        screenTimeDate: new Date().toISOString().slice(0, 10),
        totalScreenTimeMinutesToday: 25,
        lessonProgress: [
          {
            lessonId: course.modules[0].lessons[0]._id,
            isComplete: true,
            completedAt: new Date(),
            screenTimeMinutes: 15
          }
        ],
        submissions: firstAssessment ? [
          {
            assessmentId: firstAssessment._id,
            answers: { 0: 'Mercury', 1: 'True' },
            score: 100,
            rubricFeedback: 'Outstanding work on planetary astronomy!',
            gradedBy: teacher._id,
            gradedAt: new Date()
          }
        ] : []
      });
      console.log('Created Seed Progress for kid');
    }

    console.log('Seeding verification complete! Ready.');
  } catch (err) {
    console.error('Seeding error:', err);
  }
}

if (require.main === module) {
  seedDatabase().then(() => mongoose.disconnect());
}

module.exports = seedDatabase;
