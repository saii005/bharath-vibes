import React from 'react';
import ChatConsole from '../../components/ChatConsole';

export default function ParentMessages() {
  return (
    <ChatConsole
      title="Parent & Teacher Messages"
      subtitle="Real-time direct messaging with your child's instructors"
      emptyHint="No instructors available yet."
    />
  );
}
