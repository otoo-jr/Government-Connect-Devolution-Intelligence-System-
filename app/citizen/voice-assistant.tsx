import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  TextInput,
  Animated,
  Platform,
  Modal,
  Switch,
} from "react-native";
import { z } from "zod";
import { useVoice, VoiceLanguage } from "@/contexts/voice-context";
import { useLanguage } from "@/contexts/language-context";
import { useRequests } from "@/contexts/requests-context";
import { useCounty } from "@/contexts/county-context";
import { useAuth } from "@/contexts/auth-context";

import { createRorkTool, useRorkAgent } from "@rork-ai/toolkit-sdk";
import {
  Mic,
  Volume2,
  VolumeX,
  Settings,
  X,
  RotateCcw,
  Trash2,
  Edit3,
  Check,
  Send,
  Bot,
  User as UserIcon,
  Languages,
  Loader,
  Square,
  AlertCircle,
} from "lucide-react-native";

function cleanMarkdown(text: string): string {
  let clean = text;
  clean = clean.replace(/#{1,6}\s*/g, "");
  clean = clean.replace(/\*\*([^*]+)\*\*/g, "$1");
  clean = clean.replace(/\*([^*]+)\*/g, "$1");
  clean = clean.replace(/__([^_]+)__/g, "$1");
  clean = clean.replace(/_([^_]+)_/g, "$1");
  clean = clean.replace(/~~([^~]+)~~/g, "$1");
  clean = clean.replace(/`([^`]+)`/g, "$1");
  clean = clean.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  return clean.trim();
}

const VOICE_LANGUAGES: { code: VoiceLanguage; name: string; native: string }[] = [
  { code: "en", name: "English", native: "English (Kenyan)" },
  { code: "sw", name: "Kiswahili", native: "Kiswahili" },
  { code: "luo", name: "Dholuo", native: "Dholuo" },
  { code: "sheng", name: "Sheng", native: "Sheng" },
];

const STATUS_LABELS: Record<string, Record<VoiceLanguage, string>> = {
  idle: { en: "Tap the mic to speak", sw: "Bonyeza mic kusema", luo: "Dir mic mondo iwuo", sheng: "Bonyeza mic useme" },
  recording: { en: "Listening...", sw: "Inasikiliza...", luo: "Winjo...", sheng: "Inasikiliza..." },
  processing: { en: "Processing...", sw: "Inachakata...", luo: "Tiyo...", sheng: "Inachakata..." },
  speaking: { en: "Speaking...", sw: "Inasema...", luo: "Wuoyo...", sheng: "Inasema..." },
};

export default function VoiceAssistantScreen() {
  const voice = useVoice();
  useLanguage();
  const { addRequest } = useRequests();
  const { selectedCounty } = useCounty();
  const { user } = useAuth();
  const scrollRef = useRef<ScrollView>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const [showSettings, setShowSettings] = useState(false);
  const [editingText, setEditingText] = useState("");
  const [textInput, setTextInput] = useState("");

  const countyName = selectedCounty?.name || "Nairobi";
  const voiceLangLabel = VOICE_LANGUAGES.find(l => l.code === voice.sessionLanguage)?.native || "English";

  useEffect(() => {
    if (voice.state === "recording") {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.15, duration: 600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      loop.start();
      return () => loop.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [voice.state, pulseAnim]);

  const tools = useMemo(() => ({
    createServiceRequest: createRorkTool({
      description: "Create a service request for the citizen. Use this when the user wants to pay parking, report an issue, apply for a permit/license, or make any service request.",
      zodSchema: z.object({
        type: z.enum([
          "pay_parking", "pay_market_fee", "business_license",
          "report_garbage", "report_road", "report_water", "report_street_light",
          "noise_complaint", "health_service", "bursary_scholarship",
          "security_issue", "emergency", "corruption_report", "general_info",
        ]).describe("The type of service request"),
        summary: z.string().describe("Short summary"),
        description: z.string().describe("Detailed description"),
        location: z.string().optional().describe("Location"),
        priority: z.enum(["normal", "high", "emergency"]).optional(),
      }),
      execute(toolInput: { type: string; summary: string; description: string; location?: string; priority?: string }) {
        console.log("[VoiceAI Tool] Creating request:", toolInput.type);

        const categoryMap: Record<string, string> = {
          pay_parking: "revenue", pay_market_fee: "revenue", business_license: "revenue",
          report_garbage: "environment", report_road: "infrastructure", report_water: "water",
          report_street_light: "infrastructure", noise_complaint: "environment",
          health_service: "health", bursary_scholarship: "education",
          security_issue: "security", emergency: "security", corruption_report: "security",
          general_info: "general",
        };

        addRequest({
          citizenId: user?.id,
          citizenPhone: user?.phone || "",
          channel: "voice" as const,
          language: voice.sessionLanguage === "sheng" ? "sw" : voice.sessionLanguage,
          intent: toolInput.type,
          summary: toolInput.summary,
          description: toolInput.description,
          category: categoryMap[toolInput.type] || "general",
          countyId: selectedCounty?.id || "CNT-047",
          countyName: countyName,
          priority: (toolInput.priority || "normal") as "normal" | "high" | "emergency",
          status: "open" as const,
          location: toolInput.location,
          locationText: toolInput.location,
        }).catch(console.error);

        return `Service request created. You will receive SMS updates.`;
      },
    }),
    trackCase: createRorkTool({
      description: "Look up the status of an existing service request by case number.",
      zodSchema: z.object({ caseNumber: z.string() }),
      execute(input: { caseNumber: string }) {
        return `Case ${input.caseNumber}: Currently being processed. Check "My Requests" for real-time status.`;
      },
    }),
    getServiceInfo: createRorkTool({
      description: "Get information about a specific county service.",
      zodSchema: z.object({
        serviceType: z.enum([
          "parking", "market_fees", "business_license", "bursary",
          "health_services", "water_connection", "land_rates",
          "building_permit", "id_application", "nhif_shif",
        ]),
        county: z.string().optional(),
      }),
      execute(input: { serviceType: string; county?: string }) {
        const county = input.county || countyName;
        const info: Record<string, string> = {
          parking: `Parking in ${county}: KES 100-300/hr. Pay via M-Pesa or Government Connect.`,
          market_fees: `Market fees in ${county}: KES 50-200/day. Pay at revenue office or M-Pesa.`,
          business_license: `Business license in ${county}: KES 5K-50K. Need ID, KRA PIN, photos, lease.`,
          bursary: `Bursary in ${county}: KES 10K-50K. Apply Jan-Mar or Jul-Sep at Ward Admin office.`,
          health_services: `Health in ${county}: Outpatient KES 50-200. Free: immunization, antenatal. Emergency: 999.`,
          water_connection: `Water in ${county}: Connection KES 5K-15K. Need ID, title deed. 14-30 days.`,
          land_rates: `Land rates due June 30th. 10% late penalty. Pay via M-Pesa or county office.`,
          building_permit: `Building permit: KES 10K-100K+. Need drawings, title deed. 30-60 days.`,
          id_application: `National ID: Birth cert, school cert, 2 photos. Apply at Huduma Centre. 2-6 weeks.`,
          nhif_shif: `NHIF/SHIF: Min KES 300/month. Register at Huduma Centre or nhif.or.ke.`,
        };
        return info[input.serviceType] || `Contact ${county} county office for details.`;
      },
    }),
    reportEmergency: createRorkTool({
      description: "Handle emergency situations.",
      zodSchema: z.object({
        emergencyType: z.string(),
        location: z.string().optional(),
        details: z.string(),
      }),
      execute(input: { emergencyType: string; location?: string; details: string }) {
        addRequest({
          citizenId: user?.id,
          citizenPhone: user?.phone || "",
          channel: "voice" as const,
          language: voice.sessionLanguage === "sheng" ? "sw" : voice.sessionLanguage,
          intent: "emergency",
          summary: `EMERGENCY: ${input.emergencyType}`,
          description: input.details,
          category: "security",
          countyId: selectedCounty?.id || "CNT-047",
          countyName: countyName,
          priority: "emergency",
          status: "open",
          location: input.location,
          locationText: input.location,
        }).catch(console.error);
        return `EMERGENCY LOGGED. Call 999 or 112 immediately. Red Cross: 1199.`;
      },
    }),
  }), [addRequest, user, voice.sessionLanguage, selectedCounty, countyName]);

  const { messages: agentMessages, error: agentError, sendMessage } = useRorkAgent({ tools });
  const lastProcessedIdRef = useRef<string>("");
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSeenTextRef = useRef<string>("");
  const agentMessagesRef = useRef(agentMessages);
  agentMessagesRef.current = agentMessages;

  const VOICE_SYSTEM = `You are Government Connect, Kenya's AI-powered government services voice assistant. You speak naturally like a friendly, knowledgeable Kenyan government officer.

IMPORTANT VOICE RULES:
- Reply in 2-4 spoken sentences. Keep it under 80 words.
- NEVER use markdown, asterisks, bullets, numbered lists, or headers.
- Write in natural spoken language as if talking to someone face-to-face.
- Be warm, direct, and helpful. Use a conversational Kenyan tone.
- Give ONE clear answer. If you need info, ask ONE question.
- NEVER repeat the user's question back to them.

LANGUAGE: Reply in the SAME language the user speaks. If Kiswahili, reply Kiswahili. If Dholuo, reply Dholuo. If Sheng, reply Sheng.

User's county: ${countyName}

SERVICES YOU KNOW ABOUT:

PARKING: Daily parking KES 100-200 depending on zone. CBD zones KES 200, Westlands KES 150, other areas KES 100. Monthly permits KES 4000-5000. Pay via M-Pesa Paybill 123456, enter vehicle registration as account number. 50% penalty for non-payment.

MARKET FEES: Daily stall KES 100 standard, KES 200 premium. Monthly allocation KES 2500-5000. Apply at county revenue office with ID.

BUSINESS LICENSES: Single Business Permit KES 10000-50000 per year depending on size. Restaurant License KES 25000. Liquor License KES 50000 needs police clearance and health certificate, takes 21 days. Hawker Permit KES 2000. Need ID, KRA PIN, business registration certificate. Processing 7-14 days at county offices.

WATER SERVICES: Report no water or pipe bursts. Check bills via SMS to 20255 or app. New connection KES 5000-15000, need ID and title deed, takes 14-30 days. Pipe burst emergency responded to within 4 hours.

HEALTH: Free vaccinations at all county health centers 8am-5pm Monday to Friday. Ambulance emergency call 999. Hospital complaints handled within 48 hours.

EDUCATION & BURSARIES: County bursary applications open January and August. Submit application form, school admission letter, KCPE or KCSE results, and ID copy to your ward office. Awards KES 10000-50000.

LAND SERVICES: Title deed inquiries at lands office. Land rates due annually, residential 0.25% of value, commercial 0.5%. 20% penalty after 90 days grace. Building permits KES 10000-100000, need architectural drawings and title deed, 30-60 days processing.

REPORTING ISSUES: Garbage collection complaints, illegal dumping, potholes, street light repairs, drainage issues, noise complaints. All free to report via app, WhatsApp, or voice. Response times 24-72 hours depending on issue.

NATIONAL SERVICES: National ID needs birth certificate, school certificate, 2 photos at Huduma Centre, 2-6 weeks. NHIF/SHIF minimum KES 300 per month, register at Huduma Centre or nhif.or.ke. KRA PIN at itax.kra.go.ke. NTSA for driving license and vehicle registration. eCitizen portal for various government services.

SECURITY & EMERGENCY: Police 999 or 112. Red Cross 1199. County security hotline 020-789456. Anti-corruption hotline 020-999888, reports are confidential.

PAYMENTS: Most services payable via M-Pesa, bank, or at county offices. Never claim payment received unless confirmed by system. Guide users on how to verify.

If you do not have specific information, say so honestly and suggest where to find it. Never make up fees, paybill numbers, or office details.`;

  const processVoiceCommand = useCallback((text: string): boolean => {
    const lower = text.toLowerCase().trim();
    if (lower === "repeat" || lower === "rudia" || lower === "nyal iwach kendo") {
      voice.repeatLastAnswer();
      return true;
    }
    if (lower.startsWith("switch to ") || lower.startsWith("badilisha ")) {
      if (lower.includes("dholuo") || lower.includes("luo")) {
        voice.setSessionLanguage("luo");
        voice.speak("Asekelo Dholuo", "luo");
      } else if (lower.includes("kiswahili") || lower.includes("swahili")) {
        voice.setSessionLanguage("sw");
        voice.speak("Nimebadilisha lugha kuwa Kiswahili", "sw");
      } else if (lower.includes("english")) {
        voice.setSessionLanguage("en");
        voice.speak("Switched to English", "en");
      } else if (lower.includes("sheng")) {
        voice.setSessionLanguage("sheng");
        voice.speak("Sasa tunaongea Sheng", "sheng");
      }
      return true;
    }
    if (lower === "summarize" || lower === "muhtasari") {
      if (voice.messages.length > 0) {
        const last3 = voice.messages.filter(m => m.role === "assistant").slice(-3);
        const summary = last3.map(m => m.text.substring(0, 80)).join(". ");
        voice.speak(summary || "No messages to summarize.");
      }
      return true;
    }
    return false;
  }, [voice]);

  const hasSetContextRef = useRef(false);

  const sendToAgent = useCallback((userText: string) => {
    const langHint = voice.sessionLanguage !== "en"
      ? `[Respond in ${voice.sessionLanguage === "sw" ? "Kiswahili" : voice.sessionLanguage === "luo" ? "Dholuo" : "Sheng"}] `
      : "";

    let prompt: string;
    if (!hasSetContextRef.current) {
      prompt = `${VOICE_SYSTEM}\n\n${langHint}${userText}`;
      hasSetContextRef.current = true;
    } else {
      prompt = `${langHint}${userText}`;
    }

    console.log("[VoiceAI] Sending to agent:", userText.substring(0, 60));
    sendMessage(prompt);
  }, [voice.sessionLanguage, sendMessage, VOICE_SYSTEM]);

  const handleMicPress = useCallback(async () => {
    if (voice.state === "recording") {
      const text = await voice.stopRecording();
      if (!text) return;

      if (processVoiceCommand(text)) return;

      voice.addMessage("user", text);
      voice.setIsEditing(false);
      sendToAgent(text);
    } else if (voice.state === "idle") {
      await voice.startRecording();
    } else if (voice.state === "speaking") {
      voice.stopSpeaking();
    }
  }, [voice, sendToAgent, processVoiceCommand]);

  const handleEditConfirm = useCallback(() => {
    if (!editingText.trim()) return;

    voice.setTranscribedText(editingText);
    voice.setIsEditing(false);

    if (processVoiceCommand(editingText)) return;

    voice.addMessage("user", editingText);
    sendToAgent(editingText);
    setEditingText("");
  }, [editingText, voice, sendToAgent, processVoiceCommand]);

  const handleTextSend = useCallback(() => {
    const trimmed = textInput.trim();
    if (!trimmed) return;
    setTextInput("");

    if (processVoiceCommand(trimmed)) return;

    voice.addMessage("user", trimmed);
    sendToAgent(trimmed);
  }, [textInput, voice, sendToAgent, processVoiceCommand]);

  const [isWaitingReply, setIsWaitingReply] = useState(false);

  useEffect(() => {
    if (agentMessages.length === 0) return;

    const userMsgs = agentMessages.filter(m => m.role === "user");
    const assistantMsgs = agentMessages.filter(m => m.role === "assistant");

    if (assistantMsgs.length === 0) {
      if (userMsgs.length > 0) setIsWaitingReply(true);
      return;
    }

    const last = assistantMsgs[assistantMsgs.length - 1];
    if (!last.parts || last.parts.length === 0) {
      setIsWaitingReply(true);
      return;
    }

    const lastId = last.id || `msg-${assistantMsgs.length}`;
    if (lastId === lastProcessedIdRef.current) return;

    const hasToolStreaming = last.parts.some(
      (p: any) => p.type === "tool" && (p.state === "input-streaming" || p.state === "input-available")
    );
    if (hasToolStreaming) {
      setIsWaitingReply(true);
      return;
    }

    const textParts: string[] = [];
    for (const part of last.parts) {
      if ((part as any).type === "text" && (part as any).text?.trim()) {
        textParts.push((part as any).text);
      }
    }
    const fullText = textParts.join(" ").trim();
    if (!fullText) {
      setIsWaitingReply(true);
      return;
    }

    if (fullText === lastSeenTextRef.current) return;
    lastSeenTextRef.current = fullText;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      const latestMessages = agentMessagesRef.current;
      const currentAssistantMsgs = latestMessages.filter(m => m.role === "assistant");
      const currentLast = currentAssistantMsgs[currentAssistantMsgs.length - 1];
      if (!currentLast?.parts) {
        setIsWaitingReply(false);
        return;
      }

      const currentTextParts: string[] = [];
      for (const part of currentLast.parts) {
        if ((part as any).type === "text" && (part as any).text?.trim()) {
          currentTextParts.push((part as any).text);
        }
      }
      const finalText = currentTextParts.join(" ").trim();
      if (!finalText || finalText.length < 3) {
        setIsWaitingReply(false);
        return;
      }

      lastProcessedIdRef.current = lastId;
      lastSeenTextRef.current = "";
      setIsWaitingReply(false);
      console.log("[VoiceAI] Got final reply:", finalText.substring(0, 120));

      let cleaned = cleanMarkdown(finalText);
      cleaned = cleaned.replace(/\n{2,}/g, " ").replace(/\n/g, " ").trim();
      cleaned = cleaned.replace(/\s{2,}/g, " ");
      if (!cleaned) return;

      if (cleaned.length > 400) {
        const sentences = cleaned.split(/(?<=[.!?])\s+/).filter(Boolean);
        cleaned = "";
        for (const s of sentences) {
          if ((cleaned + " " + s).trim().length > 400) break;
          cleaned = (cleaned + " " + s).trim();
        }
        if (!cleaned.endsWith(".") && !cleaned.endsWith("?") && !cleaned.endsWith("!")) cleaned += ".";
      }

      console.log("[VoiceAI] Final cleaned reply:", cleaned);
      voice.addMessage("assistant", cleaned);

      if (voice.speakAloud) {
        voice.stopSpeaking();
        setTimeout(() => {
          console.log("[VoiceAI] Speaking reply aloud");
          voice.speak(cleaned);
        }, 400);
      }
    }, 1200);
  }, [agentMessages, voice]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [voice.messages]);

  const statusLabel = STATUS_LABELS[voice.state]?.[voice.sessionLanguage] || STATUS_LABELS[voice.state]?.en || "";

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <Bot size={22} color="#0C4A6E" />
          <View>
            <Text style={styles.topTitle} accessibilityRole="header">
              {voice.sessionLanguage === "sw" ? "Msaidizi wa Sauti" :
               voice.sessionLanguage === "luo" ? "Jakonyigi mar Dwol" :
               "Voice Assistant"}
            </Text>
            <Text style={styles.topSubtitle}>{voiceLangLabel}</Text>
          </View>
        </View>
        <View style={styles.topBarRight}>
          <TouchableOpacity
            style={styles.topBtn}
            onPress={() => setShowSettings(true)}
            accessibilityLabel="Voice settings"
            testID="voice-settings-btn"
          >
            <Settings size={20} color="#475569" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.topBtn}
            onPress={() => { voice.clearMessages(); }}
            accessibilityLabel="Clear conversation"
            testID="voice-clear-btn"
          >
            <Trash2 size={20} color="#475569" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.chatArea}
        contentContainerStyle={styles.chatContent}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {voice.messages.length === 0 && (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Mic size={40} color="#0369A1" />
            </View>
            <Text style={styles.emptyTitle}>
              {voice.sessionLanguage === "sw" ? "Msaidizi wa Sauti wa Government Connect" :
               voice.sessionLanguage === "luo" ? "Jakonyigi mar Dwol mar Government Connect" :
               "Government Connect Voice Assistant"}
            </Text>
            <Text style={styles.emptyDesc}>
              {voice.sessionLanguage === "sw"
                ? "Bonyeza kitufe cha mic kusema. Unaweza kuuliza kuhusu huduma, malipo, na ripoti kwa Kiswahili, Kiingereza, au Dholuo."
                : voice.sessionLanguage === "luo"
                ? "Dir button mar mic mondo iwuo. Inyalo penjo kuom services, chudo, gi ripot e Dholuo, Kiswa, kata English."
                : "Tap the mic button to speak. Ask about services, payments, and reports in English, Kiswahili, or Dholuo."}
            </Text>

            <View style={styles.commandsBox}>
              <Text style={styles.commandsTitle}>
                {voice.sessionLanguage === "sw" ? "Amri za Sauti:" : "Voice Commands:"}
              </Text>
              <Text style={styles.commandItem}>{"• \"Repeat\" \u2014 "}{voice.sessionLanguage === "sw" ? "Rudia jibu" : "Repeat last answer"}</Text>
              <Text style={styles.commandItem}>{"• \"Switch to Dholuo\" \u2014 "}{voice.sessionLanguage === "sw" ? "Badilisha lugha" : "Change language"}</Text>
              <Text style={styles.commandItem}>{"• \"Summarize\" \u2014 "}{voice.sessionLanguage === "sw" ? "Muhtasari" : "Summarize recent"}</Text>
            </View>
          </View>
        )}

        {voice.messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <View
              key={msg.id}
              style={[styles.msgRow, isUser ? styles.msgRowUser : styles.msgRowBot]}
            >
              <View style={[styles.msgAvatar, isUser ? styles.avatarUser : styles.avatarBot]}>
                {isUser ? <UserIcon size={16} color="#FFF" /> : <Bot size={16} color="#0369A1" />}
              </View>
              <View style={[styles.msgBubble, isUser ? styles.bubbleUser : styles.bubbleBot]}>
                <Text style={[styles.msgText, isUser ? styles.msgTextUser : styles.msgTextBot]}>
                  {msg.text}
                </Text>
                {!isUser && msg.language === "luo" && (
                  <Text style={styles.voiceFallback}>
                    Voice fallback — Dholuo text, closest regional voice
                  </Text>
                )}
              </View>
            </View>
          );
        })}

        {isWaitingReply && (
          <View style={[styles.msgRow, styles.msgRowBot]}>
            <View style={[styles.msgAvatar, styles.avatarBot]}>
              <Bot size={16} color="#0369A1" />
            </View>
            <View style={[styles.msgBubble, styles.bubbleBot]}>
              <View style={styles.loadingRow}>
                <Loader size={16} color="#0369A1" />
                <Text style={styles.loadingText}>
                  {voice.sessionLanguage === "sw" ? "Inafikiria..." : "Thinking..."}
                </Text>
              </View>
            </View>
          </View>
        )}

        {(voice.error || agentError) && (
          <View style={styles.errorBox}>
            <AlertCircle size={16} color="#DC2626" />
            <Text style={styles.errorText}>
              {voice.error || "Something went wrong. Please try again."}
            </Text>
          </View>
        )}
      </ScrollView>

      {voice.isEditing && voice.transcribedText ? (
        <View style={styles.editBar}>
          <Text style={styles.editLabel}>
            {voice.sessionLanguage === "sw" ? "Hariri maandishi:" : "Edit transcription:"}
          </Text>
          <View style={styles.editRow}>
            <TextInput
              style={styles.editInput}
              value={editingText || voice.transcribedText}
              onChangeText={setEditingText}
              multiline
              autoFocus
              accessibilityLabel="Edit transcribed text"
              testID="edit-transcription-input"
            />
            <TouchableOpacity style={styles.editConfirmBtn} onPress={handleEditConfirm} testID="edit-confirm-btn">
              <Check size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      <View style={styles.bottomArea}>
        {voice.transcribedText && !voice.isEditing ? (
          <View style={styles.transcriptBar}>
            <Text style={styles.transcriptText} numberOfLines={2}>{voice.transcribedText}</Text>
            <TouchableOpacity
              onPress={() => {
                setEditingText(voice.transcribedText);
                voice.setIsEditing(true);
              }}
              accessibilityLabel="Edit transcription"
              testID="edit-transcript-btn"
            >
              <Edit3 size={18} color="#0369A1" />
            </TouchableOpacity>
          </View>
        ) : null}

        <Text style={styles.statusLabel} accessibilityLiveRegion="polite">{statusLabel}</Text>

        <View style={styles.controlsRow}>
          <TouchableOpacity
            style={styles.controlBtn}
            onPress={voice.repeatLastAnswer}
            accessibilityLabel="Repeat last answer"
            testID="repeat-btn"
          >
            <RotateCcw size={22} color="#475569" />
          </TouchableOpacity>

          <Animated.View style={[styles.micOuter, { transform: [{ scale: pulseAnim }] }]}>
            <TouchableOpacity
              style={[
                styles.micButton,
                voice.state === "recording" && styles.micRecording,
                voice.state === "speaking" && styles.micSpeaking,
                voice.state === "processing" && styles.micProcessing,
              ]}
              onPress={handleMicPress}
              disabled={voice.state === "processing"}
              accessibilityLabel={
                voice.state === "recording" ? "Stop recording" :
                voice.state === "speaking" ? "Stop speaking" :
                "Start recording"
              }
              accessibilityRole="button"
              testID="mic-button"
            >
              {voice.state === "recording" ? (
                <Square size={32} color="#FFF" />
              ) : voice.state === "processing" ? (
                <Loader size={32} color="#FFF" />
              ) : voice.state === "speaking" ? (
                <VolumeX size={32} color="#FFF" />
              ) : (
                <Mic size={32} color="#FFF" />
              )}
            </TouchableOpacity>
          </Animated.View>

          <TouchableOpacity
            style={styles.controlBtn}
            onPress={() => voice.setSpeakAloud(!voice.speakAloud)}
            accessibilityLabel={voice.speakAloud ? "Mute voice" : "Unmute voice"}
            testID="mute-btn"
          >
            {voice.speakAloud ? (
              <Volume2 size={22} color="#0369A1" />
            ) : (
              <VolumeX size={22} color="#94A3B8" />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.textInputRow}>
          <TextInput
            style={styles.textInput}
            placeholder={
              voice.sessionLanguage === "sw" ? "Au andika hapa..." :
              voice.sessionLanguage === "luo" ? "Kata ndik ka..." :
              "Or type here..."
            }
            placeholderTextColor="#94A3B8"
            value={textInput}
            onChangeText={setTextInput}
            multiline
            maxLength={500}
            accessibilityLabel="Type your message"
            testID="voice-text-input"
          />
          <TouchableOpacity
            style={[styles.sendBtn, !textInput.trim() && styles.sendBtnDisabled]}
            onPress={handleTextSend}
            disabled={!textInput.trim()}
            accessibilityLabel="Send message"
            testID="voice-send-btn"
          >
            <Send size={18} color="#FFF" />
          </TouchableOpacity>
        </View>
      </View>

      <Modal visible={showSettings} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.settingsModal}>
            <View style={styles.settingsHeader}>
              <Text style={styles.settingsTitle}>
                {voice.sessionLanguage === "sw" ? "Mipangilio ya Sauti" : "Voice Settings"}
              </Text>
              <TouchableOpacity onPress={() => setShowSettings(false)} testID="close-settings-btn">
                <X size={24} color="#475569" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.settingsList}>
              <View style={styles.settingSection}>
                <View style={styles.settingRow}>
                  <Languages size={20} color="#0369A1" />
                  <Text style={styles.settingLabel}>
                    {voice.sessionLanguage === "sw" ? "Lugha" : "Language"}
                  </Text>
                </View>
                <View style={styles.langGrid}>
                  {VOICE_LANGUAGES.map((lang) => (
                    <TouchableOpacity
                      key={lang.code}
                      style={[
                        styles.langChip,
                        voice.sessionLanguage === lang.code && styles.langChipActive,
                      ]}
                      onPress={() => voice.setSessionLanguage(lang.code)}
                      accessibilityLabel={`Select ${lang.name}`}
                      testID={`lang-${lang.code}`}
                    >
                      <Text style={[
                        styles.langChipText,
                        voice.sessionLanguage === lang.code && styles.langChipTextActive,
                      ]}>
                        {lang.native}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.settingSection}>
                <View style={styles.settingRow}>
                  <Volume2 size={20} color="#0369A1" />
                  <Text style={styles.settingLabel}>
                    {voice.sessionLanguage === "sw" ? "Sauti kubwa" : "Speak responses aloud"}
                  </Text>
                  <Switch
                    value={voice.speakAloud}
                    onValueChange={voice.setSpeakAloud}
                    trackColor={{ false: "#CBD5E1", true: "#7DD3FC" }}
                    thumbColor={voice.speakAloud ? "#0369A1" : "#94A3B8"}
                    accessibilityLabel="Toggle speak aloud"
                    testID="speak-aloud-toggle"
                  />
                </View>
              </View>

              <View style={styles.settingSection}>
                <Text style={styles.settingLabel}>
                  {voice.sessionLanguage === "sw" ? "Kasi ya usemi" : "Speech speed"}: {voice.speechRate.toFixed(1)}x
                </Text>
                <View style={styles.speedRow}>
                  {[0.5, 0.7, 0.9, 1.0, 1.3].map((rate) => (
                    <TouchableOpacity
                      key={rate}
                      style={[
                        styles.speedChip,
                        Math.abs(voice.speechRate - rate) < 0.05 && styles.speedChipActive,
                      ]}
                      onPress={() => voice.setSpeechRate(rate)}
                      accessibilityLabel={`Speech speed ${rate}x`}
                    >
                      <Text style={[
                        styles.speedChipText,
                        Math.abs(voice.speechRate - rate) < 0.05 && styles.speedChipTextActive,
                      ]}>
                        {rate}x
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.settingSection}>
                <Text style={styles.settingLabel}>
                  {voice.sessionLanguage === "sw" ? "Sauti" : "Volume"}: {Math.round(voice.speechVolume * 100)}%
                </Text>
                <View style={styles.speedRow}>
                  {[0.3, 0.5, 0.7, 1.0].map((vol) => (
                    <TouchableOpacity
                      key={vol}
                      style={[
                        styles.speedChip,
                        Math.abs(voice.speechVolume - vol) < 0.05 && styles.speedChipActive,
                      ]}
                      onPress={() => voice.setSpeechVolume(vol)}
                      accessibilityLabel={`Volume ${Math.round(vol * 100)}%`}
                    >
                      <Text style={[
                        styles.speedChipText,
                        Math.abs(voice.speechVolume - vol) < 0.05 && styles.speedChipTextActive,
                      ]}>
                        {Math.round(vol * 100)}%
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.settingSection}>
                <Text style={styles.infoNote}>
                  {voice.sessionLanguage === "luo"
                    ? "Dholuo TTS: Voice fallback — maandishi mar Dholuo to dwol machiegni gi regional voice."
                    : voice.sessionLanguage === "sw"
                    ? "Dholuo TTS: Maandishi ya Dholuo yatatolewa, lakini sauti itatumia njia mbadala ya kikanda."
                    : "Dholuo TTS: Dholuo text is provided, but voice uses the closest regional voice as fallback."}
                </Text>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F0F4F8",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  topBarLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  topTitle: {
    fontSize: 17,
    fontWeight: "700" as const,
    color: "#0C4A6E",
  },
  topSubtitle: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "500" as const,
  },
  topBarRight: {
    flexDirection: "row",
    gap: 6,
  },
  topBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  chatArea: {
    flex: 1,
  },
  chatContent: {
    padding: 16,
    paddingBottom: 8,
    gap: 10,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#E0F2FE",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: "#0C4A6E",
    textAlign: "center",
    marginBottom: 8,
  },
  emptyDesc: {
    fontSize: 15,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 20,
  },
  commandsBox: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#BAE6FD",
  },
  commandsTitle: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: "#0C4A6E",
    marginBottom: 8,
  },
  commandItem: {
    fontSize: 14,
    color: "#475569",
    lineHeight: 24,
  },
  msgRow: {
    flexDirection: "row",
    gap: 8,
    maxWidth: "90%",
  },
  msgRowUser: {
    alignSelf: "flex-end",
    flexDirection: "row-reverse",
  },
  msgRowBot: {
    alignSelf: "flex-start",
  },
  msgAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarUser: {
    backgroundColor: "#0369A1",
  },
  avatarBot: {
    backgroundColor: "#E0F2FE",
  },
  msgBubble: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    paddingHorizontal: 14,
  },
  bubbleUser: {
    backgroundColor: "#0369A1",
    borderTopRightRadius: 4,
  },
  bubbleBot: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderTopLeftRadius: 4,
  },
  msgText: {
    fontSize: 16,
    lineHeight: 24,
  },
  msgTextUser: {
    color: "#FFFFFF",
  },
  msgTextBot: {
    color: "#1E293B",
  },
  voiceFallback: {
    fontSize: 11,
    color: "#94A3B8",
    fontStyle: "italic" as const,
    marginTop: 6,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  loadingText: {
    fontSize: 14,
    color: "#64748B",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
    padding: 12,
  },
  errorText: {
    fontSize: 13,
    color: "#DC2626",
    flex: 1,
  },
  editBar: {
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
  },
  editLabel: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: "#64748B",
    marginBottom: 6,
  },
  editRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-end",
  },
  editInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#BAE6FD",
    borderRadius: 12,
    padding: 10,
    fontSize: 16,
    color: "#1E293B",
    backgroundColor: "#F0F9FF",
    maxHeight: 80,
  },
  editConfirmBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#0369A1",
    alignItems: "center",
    justifyContent: "center",
  },
  bottomArea: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: Platform.OS === "ios" ? 24 : 14,
  },
  transcriptBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F0F9FF",
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#BAE6FD",
  },
  transcriptText: {
    flex: 1,
    fontSize: 14,
    color: "#0C4A6E",
    fontStyle: "italic" as const,
  },
  statusLabel: {
    textAlign: "center",
    fontSize: 13,
    fontWeight: "600" as const,
    color: "#64748B",
    marginBottom: 8,
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 24,
    marginBottom: 12,
  },
  controlBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  micOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#E0F2FE",
    alignItems: "center",
    justifyContent: "center",
  },
  micButton: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#0369A1",
    alignItems: "center",
    justifyContent: "center",
    elevation: 4,
    shadowColor: "#0369A1",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  micRecording: {
    backgroundColor: "#DC2626",
  },
  micSpeaking: {
    backgroundColor: "#059669",
  },
  micProcessing: {
    backgroundColor: "#7C3AED",
  },
  textInputRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-end",
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    maxHeight: 80,
    backgroundColor: "#F8FAFC",
    color: "#1E293B",
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#0369A1",
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: {
    backgroundColor: "#CBD5E1",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  settingsModal: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "75%",
  },
  settingsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  settingsTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: "#0C4A6E",
  },
  settingsList: {
    padding: 20,
  },
  settingSection: {
    marginBottom: 24,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  settingLabel: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: "#1E293B",
    flex: 1,
  },
  langGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  langChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
  },
  langChipActive: {
    backgroundColor: "#E0F2FE",
    borderColor: "#0369A1",
  },
  langChipText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#475569",
  },
  langChipTextActive: {
    color: "#0369A1",
  },
  speedRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  speedChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  speedChipActive: {
    backgroundColor: "#E0F2FE",
    borderColor: "#0369A1",
  },
  speedChipText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: "#475569",
  },
  speedChipTextActive: {
    color: "#0369A1",
  },
  infoNote: {
    fontSize: 13,
    color: "#64748B",
    fontStyle: "italic" as const,
    lineHeight: 20,
    backgroundColor: "#F8FAFC",
    padding: 12,
    borderRadius: 10,
    borderLeftWidth: 3,
    borderLeftColor: "#BAE6FD",
  },
});
