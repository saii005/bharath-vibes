import React from 'react';
import ChatConsole from '../../components/ChatConsole';

export default function TeacherMessages() {
  return (
    <ChatConsole
      title="Teacher Inbox"
      subtitle="Live conversations with parents and students"
      emptyHint="No parents or students registered yet."
    />
  );
}
