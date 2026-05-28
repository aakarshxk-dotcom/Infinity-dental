'use client'

import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { MessageCircle, X, Send, Bot, User, Phone } from 'lucide-react'
import { LogoIcon } from '@/components/logo'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from '@/components/ui/tooltip'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

const fallbackResponses: { patterns: RegExp; response: string }[] = [
  {
    patterns: /^(hi|hello|hey|namaste|namaskar|hii+)/i,
    response:
      "Hello! 👋 Namaste! Welcome to INFINITY INDIA Dental Surgery & Implant Centre. Main aapki kaise madad kar sakta hoon?\n\n• Appointment booking\n• Treatment information\n• Pricing queries\n• Emergency guidance\n\nAap kya jaanna chahte hain?",
  },
  {
    patterns: /(appointment|book|schedule|reserve|booking)/i,
    response:
      "Great! Aap appointment book karna chahte hain. 📅\n\nAap humare website par \"Book Consultation\" button click karke easily appointment book kar sakte hain.\n\n📍 **Clinic Timings:**\n• Mon-Fri: 9:00 AM - 7:00 PM\n• Saturday: 9:00 AM - 2:00 PM\n• Sunday: Closed\n\n📞 For urgent appointments, call: **+91 98765 43210**\n\nKya aap kisi specific treatment ke liye appointment lena chahte hain?",
  },
  {
    patterns: /(service|treatment|provide|offer|what do you)/i,
    response:
      "Hum INFINITY INDIA mein world-class dental services provide karte hain! 🦷✨\n\n🔹 **Dental Implants** - Permanent tooth replacement\n🔹 **Basal Implants** - Immediate loading implants\n🔹 **Full Mouth Rehabilitation** - Complete smile restoration\n🔹 **Smile Makeover** - Transform your smile\n🔹 **Root Canal Treatment** - Pain-free procedures\n🔹 **Cosmetic Dentistry** - Veneers, bonding & more\n🔹 **Teeth Whitening** - Professional whitening\n🔹 **Digital Smile Design** - AI-powered design\n🔹 **Guided Implant Surgery** - 3D precision\n\nKaunsi service ke baare mein detail chahiye?",
  },
  {
    patterns: /(price|cost|charge|fee|rate|kitna|paisa|amount|afford)/i,
    response:
      "Humare treatment prices bahut competitive hain! 💰\n\n💰 **Starting Prices:**\n• Dental Implants: ₹25,000 onwards\n• Basal Implants: ₹30,000 onwards\n• Root Canal: ₹5,000 onwards\n• Teeth Whitening: ₹8,000 onwards\n• Smile Makeover: ₹15,000 onwards\n• Cosmetic Dentistry: ₹10,000 onwards\n\n✅ **EMI options available**\n✅ **Insurance accepted**\n✅ **Free initial consultation**\n\nDetailed quote ke liye appointment book karein ya call karein: **+91 98765 43210**",
  },
  {
    patterns: /(emergency|urgent|pain|ache|swelling|bleeding|urgent)/i,
    response:
      "🚨 **DENTAL EMERGENCY?**\n\nAgar aapko severe pain, bleeding, ya swelling ho raha hai, turant humse contact karein!\n\n📞 **Emergency Helpline: +91 98765 43210**\n\n**Immediate Steps:**\n1. Severe bleeding: Clean gauze se pressure lagayein\n2. Tooth knocked out: Milk mein rakhein, 30 min ke andar visit karein\n3. Swelling: Ice pack lagayein\n4. Pain: Over-the-counter painkiller lein (aspirin avoid karein)\n\n⚠️ Please don't delay — dental emergencies mein time bahut important hai!",
  },
  {
    patterns: /(location|address|where|direction|map|kahan|pata)/i,
    response:
      "📍 **INFINITY INDIA - Dental Surgery & Implant Centre**\n\n🏥 Address: Near Boring Road Crossing, Boring Road, Patna - 800001, Bihar\n\n🚗 Easy to reach location with parking facility\n🚌 Well connected by public transport\n\n📞 Directions ke liye call karein: **+91 98765 43210**",
  },
  {
    patterns: /(timing|hours|time|open|close|khula|baja|when)/i,
    response:
      "🕐 **Clinic Timings:**\n\n📅 **Monday - Friday:** 9:00 AM - 7:00 PM\n📅 **Saturday:** 9:00 AM - 2:00 PM\n📅 **Sunday:** Closed\n\n✅ Emergency cases mein Sunday par bhi available\n✅ Late evening appointments available on request\n\nKya aap appointment book karna chahte hain?",
  },
  {
    patterns: /(doctor|dr|dubey|abhishek|surgeon|dentist)/i,
    response:
      "👨‍⚕️ **Dr. Abhishek Kumar Dubey**\n\n🏆 Chief Dental Surgeon & Implantologist\n🎓 12+ Years of Experience\n🦷 12,000+ Successful Implants\n⭐ 4.9★ Patient Rating\n\n**Specializations:**\n• Dental Implants & Basal Implants\n• Full Mouth Rehabilitation\n• Cosmetic Dentistry\n• Guided Implant Surgery\n• Digital Smile Design\n\nDr. Dubey se consultation book karein — aapko personalized treatment plan milega!",
  },
  {
    patterns: /(implant|basal|dental implant)/i,
    response:
      "🦷 **Dental Implants at INFINITY INDIA**\n\nImplant ek titanium screw hai jo jawbone mein lagaya jata hai — natural tooth jaisa look aur feel deta hai!\n\n**Types:**\n🔹 **Conventional Implants** - ₹25,000 onwards\n🔹 **Basal Implants** - ₹30,000 onwards (Immediate loading!)\n🔹 **All-on-4/All-on-6** - Full arch solution\n\n**Why INFINITY INDIA?**\n✅ 12,000+ successful implants\n✅ 3D Guided Surgery (painless!)\n✅ Lifetime warranty on implants\n✅ EMI available\n✅ International quality standards",
  },
  {
    patterns: /(smile|makeover|whitening|cosmetic|veneer)/i,
    response:
      "✨ **Smile Makeover at INFINITY INDIA**\n\nAapka smile deserve karta hai perfection! Hamare cosmetic treatments:\n\n🦷 **Teeth Whitening** - ₹8,000 onwards\n💎 **Veneers** - ₹8,000 per tooth onwards\n🎭 **Digital Smile Design** - AI powered\n🌟 **Complete Smile Makeover** - ₹15,000 onwards\n\n**Free Smile Assessment available!**",
  },
  {
    patterns: /(thank|thanks|dhanyavad|shukriya)/i,
    response:
      "Aapka shukriya! 🙏 Thank you for contacting INFINITY INDIA.\n\nAgar aapko aur kuch bhi jaanna ho, toh feel free to ask!\n\n📞 **Call:** +91 98765 43210\n📧 **Email:** info@infinityindiadental.com\n\nAapka din shubh ho! 😊",
  },
  {
    patterns: /(root canal|rct|infection|cavity|decay)/i,
    response:
      "🦷 **Root Canal Treatment at INFINITY INDIA**\n\nRoot canal se aapka natural tooth bachaya jaata hai!\n\n💰 **Starting from ₹5,000**\n\n✅ Painless procedure\n✅ Single-sitting RCT available\n✅ Rotary endodontics for precision\n✅ Digital X-ray\n✅ Post & core for weakened teeth\n✅ Crown placement included",
  },
]

const defaultResponse =
  "Thank you for your query! 🙏\n\nMain INFINITY INDIA ka AI Dental Assistant hoon. Aap mujhse pooch sakte hain:\n\n• **Appointment** booking ke baare mein\n• **Services & treatments** ki information\n• **Pricing** details\n• **Emergency** guidance\n• **Doctor** profile\n• **Clinic location & timings**\n\nAap kya jaanna chahte hain? 😊"

function getLocalResponse(message: string): string {
  for (const item of fallbackResponses) {
    if (item.patterns.test(message)) {
      return item.response
    }
  }
  return defaultResponse
}

const quickReplies = [
  { label: 'Book Appointment', icon: '📅' },
  { label: 'Services', icon: '🦷' },
  { label: 'Pricing', icon: '💰' },
  { label: 'Emergency', icon: '🚨' },
]

const initialMessage: Message = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Hello! 👋 I'm INFINITY's AI Dental Assistant. I can help you with:\n\n• Appointment booking\n• Treatment information\n• Pricing queries\n• Emergency guidance\n\nHow can I help you today?",
  timestamp: new Date(2024, 0, 1),
}

function TypingIndicator() {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
      className="flex items-start gap-2 px-4 py-2">
      <div className="flex-shrink-0 w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center overflow-hidden">
        <LogoIcon size={24} rounded="rounded-full" />
      </div>
      <div className="rounded-2xl rounded-tl-sm px-4 py-3 bg-white/80 backdrop-blur-sm border border-slate-200 shadow-sm">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span key={i} className="w-2 h-2 rounded-full bg-blue-400"
              animate={{ y: [0, -6, 0], opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }} />
          ))}
        </div>
      </div>
    </motion.div>
  )
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user'
  const formattedTime = useMemo(() => {
    const h = message.timestamp.getHours()
    const m = message.timestamp.getMinutes()
    const period = h >= 12 ? 'PM' : 'AM'
    const hour12 = h % 12 || 12
    return `${hour12}:${m.toString().padStart(2, '0')} ${period}`
  }, [message.timestamp])

  return (
    <motion.div initial={{ opacity: 0, y: 12, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3, ease: [0.25, 0.4, 0.25, 1] }}
      className={`flex items-start gap-2 px-4 py-1.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center overflow-hidden ${
        isUser ? 'bg-gradient-to-br from-blue-400 to-indigo-500' : 'bg-gradient-to-br from-blue-500 to-indigo-600'
      }`}>
        {isUser ? <User className="w-3.5 h-3.5 text-white" /> : <LogoIcon size={24} rounded="rounded-full" />}
      </div>
      <div className={`max-w-[80%] flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
        <div className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          isUser
            ? 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white rounded-tr-sm shadow-sm'
            : 'bg-white/80 backdrop-blur-sm border border-slate-200 shadow-sm rounded-tl-sm text-slate-700'
        }`}>
          {message.content.split('\n').map((line, i) => {
            const parts = line.split(/(\*\*[^*]+\*\*)/g)
            return (
              <span key={i}>
                {i > 0 && <br />}
                {parts.map((part, j) => {
                  if (part.startsWith('**') && part.endsWith('**')) {
                    return <strong key={j} className="font-semibold text-blue-500">{part.slice(2, -2)}</strong>
                  }
                  return <span key={j}>{part}</span>
                })}
              </span>
            )
          })}
        </div>
        <span className="text-[10px] text-slate-400 mt-1 px-1">{formattedTime}</span>
      </div>
    </motion.div>
  )
}

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([initialMessage])
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => { scrollToBottom() }, [messages, isTyping, scrollToBottom])
  useEffect(() => { if (isOpen) setTimeout(() => inputRef.current?.focus(), 300) }, [isOpen])

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isTyping) return
    const userMessage: Message = { id: `user-${Date.now()}`, role: 'user', content: text.trim(), timestamp: new Date() }
    setMessages((prev) => [...prev, userMessage])
    setInputValue('')
    setIsTyping(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text.trim() }),
      })
      if (res.ok) {
        const data = await res.json()
        const botMessage: Message = { id: `bot-${Date.now()}`, role: 'assistant', content: data.response || data.message || defaultResponse, timestamp: new Date() }
        setMessages((prev) => [...prev, botMessage])
      } else { throw new Error('API unavailable') }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 600 + Math.random() * 800))
      const botMessage: Message = { id: `bot-${Date.now()}`, role: 'assistant', content: getLocalResponse(text.trim()), timestamp: new Date() }
      setMessages((prev) => [...prev, botMessage])
    } finally { setIsTyping(false) }
  }, [isTyping])

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); sendMessage(inputValue) }
  const handleQuickReply = (label: string) => { sendMessage(label) }

  return (
    <>
      <AnimatePresence>
        {!isOpen && (
          <motion.div initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.25, 0.4, 0.25, 1] }} className="fixed bottom-6 right-6 z-50">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <motion.button onClick={() => setIsOpen(true)}
                    className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/25 cursor-pointer group relative"
                    whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}
                    aria-label="Open AI Assistant">
                    <MessageCircle className="w-6 h-6 text-white group-hover:scale-110 transition-transform" />
                    <motion.span className="absolute inset-0 rounded-full border-2 border-blue-400"
                      animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }} />
                  </motion.button>
                </TooltipTrigger>
                <TooltipContent side="left" sideOffset={8}>
                  <p className="text-xs font-medium">AI Assistant</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div initial={{ opacity: 0, y: 40, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.9 }} transition={{ duration: 0.35, ease: [0.25, 0.4, 0.25, 1] }}
            className="fixed bottom-6 right-6 z-50 w-[calc(100vw-3rem)] sm:w-[380px] h-[520px] sm:h-[540px] flex flex-col overflow-hidden rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200 shadow-xl">
            <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-gradient-to-r from-blue-50 to-indigo-50">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center overflow-hidden">
                  <LogoIcon size={32} rounded="rounded-full" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800 leading-tight">INFINITY AI Assistant</h3>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-[11px] text-emerald-600 font-medium">Online • Ready to help</span>
                  </div>
                </div>
              </div>
              <motion.button onClick={() => setIsOpen(false)}
                className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-50 transition-all cursor-pointer"
                whileHover={{ scale: 1.1, rotate: 90 }} whileTap={{ scale: 0.9 }}
                aria-label="Close chat">
                <X className="w-4 h-4 text-slate-500" />
              </motion.button>
            </div>

            <ScrollArea className="flex-1 py-3">
              <div className="flex flex-col gap-1">
                {messages.map((msg) => (<MessageBubble key={msg.id} message={msg} />))}
                <AnimatePresence>{isTyping && <TypingIndicator />}</AnimatePresence>
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            <div className="flex-shrink-0 px-3 py-2 border-t border-slate-200">
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                {quickReplies.map((chip) => (
                  <motion.button key={chip.label} onClick={() => handleQuickReply(chip.label)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-white border border-blue-200 text-blue-600 whitespace-nowrap hover:bg-blue-50 hover:shadow-sm transition-all cursor-pointer flex-shrink-0"
                    whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} disabled={isTyping}>
                    <span>{chip.icon}</span><span>{chip.label}</span>
                  </motion.button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="flex-shrink-0 flex items-center gap-2 px-3 py-3 border-t border-slate-200 bg-white">
              <div className="flex-1 relative">
                <input ref={inputRef} type="text" value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Type your message..." disabled={isTyping}
                  className="w-full h-10 px-4 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all disabled:opacity-50" />
              </div>
              <motion.button type="submit" disabled={!inputValue.trim() || isTyping}
                className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white shadow-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-blue-500/30 transition-shadow"
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.9 }}
                aria-label="Send message">
                <Send className="w-4 h-4" />
              </motion.button>
            </form>

            <div className="flex-shrink-0 px-4 py-1.5 border-t border-slate-200 bg-slate-50/50">
              <p className="text-[10px] text-slate-400 text-center font-medium">
                Powered by{' '}<span className="gradient-text-cyan font-bold">INFINITY INDIA</span> AI
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
