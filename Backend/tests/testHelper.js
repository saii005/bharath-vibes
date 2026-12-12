const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const supertest = require('supertest');

// Set test environment
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_1234567890';

const app = require('../server');
const User = require('../models/User');
const Course = require('../models/Course');
const Cohort = require('../models/Cohort');
const Progress = require('../models/Progress');

let mongodProcess = null;
let testDbPath = null;
const TEST_PORT = 27099;
const TEST_MONGO_URI = `mongodb://127.0.0.1:${TEST_PORT}/lumina_academy_test`;

const isPortOpen = (port) => {
  return new Promise((resolve) => {
    const net = require('net');
    const socket = new net.Socket();
    socket.setTimeout(500);
    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.on('error', () => {
      resolve(false);
    });
    socket.connect(port, '127.0.0.1');
  });
};

const setupTestDB = async () => {
  // Check if standard port 27017 or test port 27099 is already running
  const standardPortRunning = await isPortOpen(27017);
  let uri = TEST_MONGO_URI;

  if (standardPortRunning) {
    uri = 'mongodb://127.0.0.1:27017/lumina_academy_test';
  } else {
    // Start local mongod on TEST_PORT
    testDbPath = path.join(__dirname, '..', `test_data_${Date.now()}`);
    if (!fs.existsSync(testDbPath)) fs.mkdirSync(testDbPath, { recursive: true });

    const mongodPath = 'C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe';
    mongodProcess = spawn(mongodPath, [
      '--dbpath', testDbPath,
      '--port', String(TEST_PORT),
      '--bind_ip', '127.0.0.1'
    ]);

    // Wait until mongod is ready
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('mongod startup timeout')), 10000);
      mongodProcess.stdout.on('data', (data) => {
        if (data.toString().includes('Waiting for connections')) {
          clearTimeout(timeout);
          resolve();
        }
      });
      mongodProcess.stderr.on('data', (data) => {
        console.error('mongod stderr:', data.toString());
      });
      mongodProcess.on('error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });
  }

  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }

  await mongoose.connect(uri);
};

const teardownTestDB = async () => {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.dropDatabase();
      await mongoose.disconnect();
    }
  } catch (err) {
    // ignore
  }

  if (mongodProcess) {
    mongodProcess.kill();
    mongodProcess = null;
  }

  if (testDbPath && fs.existsSync(testDbPath)) {
    try {
      fs.rmSync(testDbPath, { recursive: true, force: true });
    } catch (e) {
      // transient lock in windows
    }
  }
};

const clearDatabase = async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
};

const createTestUser = async (role = 'kid', overrides = {}) => {
  const rand = Math.round(Math.random() * 1000000);
  const plainPassword = overrides.password || 'password123';
  const hashedPassword = await bcrypt.hash(plainPassword, 6);

  const userData = {
    name: `Test ${role} ${rand}`,
    email: `${role}${rand}@test.com`,
    password: hashedPassword,
    role,
    ...overrides
  };

  const user = await User.create(userData);
  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });

  return { user, token, plainPassword };
};

const createTestCourse = async (teacherId, overrides = {}) => {
  const courseData = {
    title: 'Cosmic Science 101',
    description: 'Learn astrophysics and astronomy.',
    program: 'Astronomy',
    level: 'beginner',
    teacher: teacherId,
    isPublished: true,
    modules: [
      {
        title: 'Module 1: The Solar System',
        order: 1,
        lessons: [
          {
            title: 'The Sun',
            order: 1,
            contentType: 'video',
            videoUrl: 'https://youtube.com/embed/test',
            durationMinutes: 10,
            isPublished: true,
            assessments: [
              {
                title: 'Sun Quiz',
                type: 'quiz',
                passScore: 60,
                questions: [
                  {
                    prompt: 'The sun is a star?',
                    type: 'true_false',
                    options: ['True', 'False'],
                    correctAnswer: 'True'
                  },
                  {
                    prompt: 'What color is the sun?',
                    type: 'mcq',
                    options: ['Yellow', 'Blue', 'Green'],
                    correctAnswer: 'Yellow'
                  }
                ]
              }
            ]
          },
          {
            title: 'Draft Lesson (Unpublished)',
            order: 2,
            contentType: 'text',
            durationMinutes: 5,
            isPublished: false,
            assessments: []
          }
        ]
      }
    ],
    ...overrides
  };

  return await Course.create(courseData);
};

module.exports = {
  app,
  request: supertest(app),
  setupTestDB,
  teardownTestDB,
  clearDatabase,
  createTestUser,
  createTestCourse,
  models: { User, Course, Cohort, Progress }
};
