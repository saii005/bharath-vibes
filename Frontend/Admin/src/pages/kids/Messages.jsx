import React from 'react';
import ChatConsole from '../../components/ChatConsole';

export default function KidsMessages() {
  const quickQuestions = [
    'How do I earn more stars? ⭐',
    'When is the next live class? 📅',
    'Can I retake a quiz? 🎯',
    'I need help on the lesson! 💡'
  ];

  return (
    <ChatConsole
      title="Ask Your Teacher"
      subtitle="Chat in real time with your Bharath Vibes instructors"
      quickPrompts={quickQuestions}
      emptyHint="No teachers registered yet."
    />
  );
}
