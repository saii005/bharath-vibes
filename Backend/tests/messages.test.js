const { describe, it } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const { io: Client } = require('socket.io-client');
const { app, request, createTestUser } = require('./testHelper');

describe('Real-Time Messaging API & Socket.IO (/api/messages)', () => {
  it('lists teacher contacts for parent/kid and sends persisted messages with read tracking', async () => {
    const { user: teacher, token: teacherToken } = await createTestUser('teacher');
    const { user: parent, token: parentToken } = await createTestUser('parent');
    await createTestUser('kid');

    // Parent contacts list should include teacher (and not other kids/parents)
    const contactsRes = await request
      .get('/api/messages/contacts')
      .set('Authorization', `Bearer ${parentToken}`)
      .expect(200);

    assert.strictEqual(contactsRes.body.length, 1);
    assert.strictEqual(contactsRes.body[0]._id.toString(), teacher._id.toString());

    // Parent sends a message to teacher
    const sendRes = await request
      .post('/api/messages')
      .set('Authorization', `Bearer ${parentToken}`)
      .send({
        recipientId: teacher._id,
        text: 'Namaste! How is Aarav doing in astronomy?'
      })
      .expect(201);

    assert.strictEqual(sendRes.body.text, 'Namaste! How is Aarav doing in astronomy?');
    assert.strictEqual(sendRes.body.readAt, null);

    // Teacher unread count should be 1
    const unreadBefore = await request
      .get('/api/messages/unread-count')
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(200);
    assert.strictEqual(unreadBefore.body.unreadCount, 1);

    // Teacher opens conversation -> returns message and marks as read
    const convRes = await request
      .get(`/api/messages/${parent._id}`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(200);

    assert.strictEqual(convRes.body.messages.length, 1);
    assert.strictEqual(convRes.body.messages[0].text, 'Namaste! How is Aarav doing in astronomy?');

    // Unread count should now be 0
    const unreadAfter = await request
      .get('/api/messages/unread-count')
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(200);
    assert.strictEqual(unreadAfter.body.unreadCount, 0);
  });

  it('rejects empty message body with 400 Bad Request', async () => {
    const { user: teacher } = await createTestUser('teacher');
    const { token: kidToken } = await createTestUser('kid');

    const res = await request
      .post('/api/messages')
      .set('Authorization', `Bearer ${kidToken}`)
      .send({ recipientId: teacher._id, text: '   ' })
      .expect(400);

    assert.match(res.body.message, /required/i);
  });

  it('delivers real-time message:new via Socket.IO and rejects unauthenticated sockets', async () => {
    const { user: teacher, token: teacherToken } = await createTestUser('teacher');
    const { token: kidToken } = await createTestUser('kid');

    const httpServer = http.createServer(app);
    const ioServer = app.initSocket(httpServer, ['*']);

    await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    const port = httpServer.address().port;
    const baseUrl = `http://127.0.0.1:${port}`;

    // 1. Unauthenticated socket must fail handshake
    await new Promise((resolve, reject) => {
      const badClient = Client(baseUrl, { auth: { token: 'invalid_token' }, reconnection: false });
      badClient.on('connect_error', (err) => {
        assert.match(err.message, /invalid|token/i);
        badClient.close();
        resolve();
      });
      badClient.on('connect', () => {
        badClient.close();
        reject(new Error('Should not have connected with invalid token'));
      });
    });

    // 2. Authenticated teacher + kid connect and exchange a real-time message
    const teacherSocket = Client(baseUrl, { auth: { token: teacherToken }, reconnection: false });
    const kidSocket = Client(baseUrl, { auth: { token: kidToken }, reconnection: false });

    await Promise.all([
      new Promise((resolve) => teacherSocket.on('connect', resolve)),
      new Promise((resolve) => kidSocket.on('connect', resolve))
    ]);

    const receivedByTeacher = new Promise((resolve) => {
      teacherSocket.on('message:new', (msg) => {
        resolve(msg);
      });
    });

    const ackResult = await new Promise((resolve) => {
      kidSocket.emit(
        'message:send',
        { recipientId: teacher._id.toString(), text: 'Hello teacher via live socket!' },
        resolve
      );
    });

    assert.strictEqual(ackResult.ok, true);
    const livePayload = await receivedByTeacher;
    assert.strictEqual(livePayload.text, 'Hello teacher via live socket!');

    teacherSocket.close();
    kidSocket.close();
    await new Promise((resolve) => ioServer.close(() => resolve()));
  });
});
