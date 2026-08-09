import React, { useState, useEffect, useRef } from 'react';
import { getChatbotResponse } from '../services/geminiService';
import type { ChatMessage } from '../types';
import { SparklesIcon } from './icons/SparklesIcon';
import { useLanguage } from '../contexts/LanguageContext';

interface GeminiSummaryProps {
    onClose: () => void;
    initialMessage?: ChatMessage;
}

const GeminiSummary: React.FC<GeminiSummaryProps> = ({ onClose, initialMessage }) => {
  const { t, language } = useLanguage();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const isInitialLoad = useRef(true);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load chat history from local storage on initial mount
    try {
        const savedMessages = localStorage.getItem('aarogyaMithraChatHistory');
        if (savedMessages) {
            setMessages(JSON.parse(savedMessages));
        } else {
             const firstMessage = initialMessage 
                ? initialMessage 
                : { role: 'model' as const, text: t('ai_chat_hello') };
            setMessages([firstMessage]);
        }
    } catch (error) {
        console.error("Failed to load chat history:", error);
         const firstMessage = { role: 'model' as const, text: t('ai_chat_hello') };
         setMessages([firstMessage]);
    }
  }, [t, initialMessage]);

  useEffect(() => {
    // Save messages to local storage, but skip the very first render
    if (isInitialLoad.current) {
        isInitialLoad.current = false;
        return;
    }
    try {
        localStorage.setItem('aarogyaMithraChatHistory', JSON.stringify(messages));
    } catch(error) {
        console.error("Failed to save chat history:", error);
    }
  }, [messages]);

  useEffect(() => {
    // Auto-scroll to the latest message
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);


  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMessage: ChatMessage = { role: 'user', text: input };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const responseText = await getChatbotResponse(newMessages, language);
      const modelMessage: ChatMessage = { role: 'model', text: responseText };
      setMessages([...newMessages, modelMessage]);
    } catch (error) {
      const errorMessage: ChatMessage = { role: 'model', text: t('ai_chat_error') };
      setMessages([...newMessages, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-[70vh] w-96 max-w-full flex-col rounded-lg border bg-surface shadow-xl">
      <div className="flex items-center justify-between border-b p-4">
        <div className="flex items-center space-x-2">
            <SparklesIcon className="h-6 w-6 text-primary" />
            <h3 className="text-lg font-bold text-gray-900">{t('ai_chat_title')}</h3>
        </div>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-800">&times;</button>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-xs rounded-lg px-4 py-2 lg:max-w-md ${msg.role === 'user' ? 'bg-primary text-white' : 'bg-gray-200 text-gray-800'}`}>
              <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
            </div>
          </div>
        ))}
        {isLoading && (
            <div className="flex justify-start">
                <div className="rounded-lg bg-gray-200 px-4 py-2 text-sm">
                    <span className="animate-pulse">{t('ai_chat_thinking')}</span>
                </div>
            </div>
        )}
        <div ref={chatEndRef} />
      </div>
      <div className="flex items-center border-t p-4">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          placeholder={t('ai_chat_placeholder')}
          className="w-full rounded-md border-gray-300 focus:border-primary focus:ring-primary"
          disabled={isLoading}
        />
        <button onClick={handleSend} disabled={isLoading} className="ml-4 rounded-md bg-primary px-4 py-2 font-medium text-white hover:bg-primary-dark disabled:bg-gray-400">
          {t('sending')}
        </button>
      </div>
    </div>
  );
};

export default GeminiSummary;
