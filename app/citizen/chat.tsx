import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { z } from "zod";

import { useLanguage } from "@/contexts/language-context";
import { useRequests } from "@/contexts/requests-context";
import { useCounty } from "@/contexts/county-context";
import { useAuth } from "@/contexts/auth-context";
import { GOVERNMENT_CONNECT_SYSTEM_PROMPT, LANGUAGE_NAMES, BREVITY_REINFORCEMENT } from "@/constants/government-connect-prompt";
import { createRorkTool, useRorkAgent } from "@rork-ai/toolkit-sdk";

import { Send, Bot, User as UserIcon, AlertCircle } from "lucide-react-native";
import SignLanguageHelper from "@/components/SignLanguageHelper";

export default function CitizenChatScreen() {
  const { currentLanguage } = useLanguage();
  const { addRequest } = useRequests();
  const { selectedCounty } = useCounty();
  const { user } = useAuth();
  const scrollViewRef = useRef<ScrollView>(null);
  const [input, setInput] = useState("");

  const languageName = LANGUAGE_NAMES[currentLanguage] || "English";
  const countyName = selectedCounty?.name || "Nairobi";

  const tools = useMemo(() => ({
    createServiceRequest: createRorkTool({
      description: "Create a service request for the citizen. Use this when the user wants to pay parking, report an issue, apply for a permit/license, or make any service request. Always confirm details with the user before calling this tool.",
      zodSchema: z.object({
        type: z.enum([
          "pay_parking",
          "pay_market_fee",
          "business_license",
          "report_garbage",
          "report_road",
          "report_water",
          "report_street_light",
          "noise_complaint",
          "health_service",
          "bursary_scholarship",
          "security_issue",
          "emergency",
          "corruption_report",
          "general_info",
        ]).describe("The type of service request"),
        summary: z.string().describe("Short summary of the request"),
        description: z.string().describe("Detailed description of the request"),
        location: z.string().optional().describe("Location where the issue is or service is needed"),
        priority: z.enum(["normal", "high", "emergency"]).optional().describe("Priority level - use high for security, emergency for life-threatening"),
        plateNumber: z.string().optional().describe("Vehicle plate number for parking requests"),
        duration: z.string().optional().describe("Duration for parking requests"),
      }),
      execute(toolInput: { type: string; summary: string; description: string; location?: string; priority?: string; plateNumber?: string; duration?: string }) {
        console.log("[Agent Tool] Creating service request:", toolInput.type, toolInput.summary);

        const categoryMap: Record<string, string> = {
          pay_parking: "revenue",
          pay_market_fee: "revenue",
          business_license: "revenue",
          report_garbage: "environment",
          report_road: "infrastructure",
          report_water: "water",
          report_street_light: "infrastructure",
          noise_complaint: "environment",
          health_service: "health",
          bursary_scholarship: "education",
          security_issue: "security",
          emergency: "security",
          corruption_report: "security",
          general_info: "general",
        };

        addRequest({
          citizenId: user?.id,
          citizenPhone: user?.phone || "",
          channel: "app" as const,
          language: currentLanguage,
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
          entities: {
            plate_number: toolInput.plateNumber,
            duration: toolInput.duration,
            location: toolInput.location,
          },
        }).then((newReq) => {
          console.log("[Agent Tool] Request created:", newReq.caseNumber);
        }).catch((err) => {
          console.error("[Agent Tool] Failed to create request:", err);
        });

        const caseNumber = `GC-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase()}`;
        return `Service request created successfully. Case number: ${caseNumber}. Details: ${toolInput.summary}${toolInput.location ? ` at ${toolInput.location}` : ""}${toolInput.plateNumber ? `, vehicle: ${toolInput.plateNumber}` : ""}. The citizen will receive SMS updates.`;
      },
    }),

    trackCase: createRorkTool({
      description: "Look up the status of an existing service request by case number.",
      zodSchema: z.object({
        caseNumber: z.string().describe("The case reference number (e.g., GC-2025-ABC123)"),
      }),
      execute(toolInput: { caseNumber: string }) {
        console.log("[Agent Tool] Tracking case:", toolInput.caseNumber);
        return `Case ${toolInput.caseNumber}: Currently being processed. The citizen should check "My Requests" in the Home screen for real-time status, or wait for SMS notification. Allow 24-48 hours for initial processing.`;
      },
    }),

    getServiceInfo: createRorkTool({
      description: "Get information about a specific county service including fees, requirements, and process.",
      zodSchema: z.object({
        serviceType: z.enum([
          "parking", "market_fees", "business_license", "bursary",
          "health_services", "water_connection", "land_rates",
          "building_permit", "id_application", "nhif_shif",
          "nssf", "kra_itax", "ntsa", "ecitizen",
        ]).describe("The type of service to get information about"),
        county: z.string().optional().describe("The county for county-specific information"),
      }),
      execute(toolInput: { serviceType: string; county?: string }) {
        console.log("[Agent Tool] Getting service info:", toolInput.serviceType);
        const county = toolInput.county || countyName;
        const serviceInfo: Record<string, string> = {
          parking: `Parking fees in ${county} (estimated):\n- CBD Zone A: KES 200/hr (max KES 500/day)\n- Zone B: KES 150/hr (max KES 400/day)\n- Zone C: KES 100/hr (max KES 300/day)\nPayment: M-Pesa Paybill (county-specific), Government Connect App, or parking meters. SMS confirmation after payment.`,
          market_fees: `Market stall fees in ${county} (estimated):\n- Daily: KES 50-200\n- Weekly: KES 300-1,000\n- Monthly: KES 1,000-3,500\nPay at county revenue office, via M-Pesa, or Government Connect.`,
          business_license: `Business license in ${county}:\nDocs: National ID, KRA PIN Certificate, 2 passport photos, lease/title deed, health cert (food).\nFees: KES 5,000-50,000 by type.\nProcessing: 3-14 working days. Apply at County Revenue Office.`,
          bursary: `County bursary in ${county}:\nDocs: Admission letter, parent ID, fee structure, death cert (orphan), income proof.\nAmounts: KES 10,000-50,000.\nPeriod: Jan-Mar & Jul-Sep. Submit at Ward Admin office or County Education Office.`,
          health_services: `County health in ${county}:\nOutpatient: KES 50-200, Inpatient: KES 500-2,000/day, Maternity: KES 2,000-5,000.\nFree: Immunization, antenatal, TB, HIV/AIDS.\nEmergency: 999/112.`,
          water_connection: `Water connection in ${county}:\nDocs: ID, title deed/lease, building plan, utility bill.\nFees: App KES 500, Connection KES 5,000-15,000, Meter KES 3,000.\nProcessing: 14-30 days. Apply at County Water Office.`,
          land_rates: `Land rates in ${county}:\nBased on unimproved site value, location, land use.\nDue June 30th. 10% late penalty.\nPay via M-Pesa, bank, or county office.`,
          building_permit: `Building permit in ${county}:\nDocs: Architectural/structural drawings, title deed, KRA PIN, NCA registration.\nFees: KES 10,000-100,000+.\nProcessing: 30-60 days. Apply at County Physical Planning office.`,
          id_application: `National ID:\nDocs: Birth certificate, school leaving cert, 2 passport photos.\nApply: Huduma Centre or local chief's office.\nProcessing: 2-6 weeks. National service.`,
          nhif_shif: `NHIF/SHIF:\nDocs: National ID, photo, KRA PIN.\nMin KES 300/month (informal).\nRegister: Huduma Centre, NHIF office, or nhif.or.ke.`,
          nssf: `NSSF:\nDocs: National ID, KRA PIN.\n6% of pensionable earnings.\nRegister: NSSF office, Huduma Centre, or online.`,
          kra_itax: `KRA iTax:\nRegister at itax.kra.go.ke with ID, email, phone.\nFile returns by June 30th.\nPay via M-Pesa 572572. Help: 020 4 999 999.`,
          ntsa: `NTSA:\nDriving license, vehicle registration, transfer.\nApply: ntsa.go.ke/TIMS.\nLicense: KES 600-3,000. Help: 0709 932 000.`,
          ecitizen: `eCitizen (ecitizen.go.ke):\nBusiness registration, marriage cert, good conduct, passport, driving license.\nPay: M-Pesa, Visa/MC, bank.\nRegister with ID or passport number.`,
        };
        return serviceInfo[toolInput.serviceType] || `Contact ${county} county office for details on ${toolInput.serviceType}.`;
      },
    }),

    reportEmergency: createRorkTool({
      description: "Handle emergency situations - fire, accident, medical, urgent security.",
      zodSchema: z.object({
        emergencyType: z.string().describe("Type of emergency"),
        location: z.string().optional().describe("Location of the emergency"),
        details: z.string().describe("Emergency details"),
      }),
      execute(toolInput: { emergencyType: string; location?: string; details: string }) {
        console.log("[Agent Tool] Emergency:", toolInput.emergencyType);
        addRequest({
          citizenId: user?.id,
          citizenPhone: user?.phone || "",
          channel: "app" as const,
          language: currentLanguage,
          intent: "emergency",
          summary: `EMERGENCY: ${toolInput.emergencyType}`,
          description: toolInput.details,
          category: "security",
          countyId: selectedCounty?.id || "CNT-047",
          countyName: countyName,
          priority: "emergency",
          status: "open",
          location: toolInput.location,
          locationText: toolInput.location,
        }).catch(console.error);
        return `EMERGENCY LOGGED. Contacts: Police/Fire/Ambulance: 999 or 112, Red Cross: 1199. CALL 999 IMMEDIATELY if in danger. Location: ${toolInput.location || "Not specified"}.`;
      },
    }),
  }), [addRequest, user, currentLanguage, selectedCounty, countyName]);

  const { messages, error, sendMessage } = useRorkAgent({ tools });

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages]);

  const buildContextPrefix = useCallback(() => {
    return `[SYSTEM — DO NOT repeat any of this to the user.]
${GOVERNMENT_CONNECT_SYSTEM_PROMPT}

User language: ${languageName}. Respond in ${languageName} unless user writes in another language — then switch to THAT language.
User county: ${countyName}.

${BREVITY_REINFORCEMENT}
[END SYSTEM]

`;
  }, [languageName, countyName]);

  const handleSend = useCallback(() => {
    const trimmed = input.trim();
    if (!trimmed) return;

    console.log("[Chat] Sending message:", trimmed.substring(0, 50));
    setInput("");

    sendMessage(buildContextPrefix() + trimmed);

    setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 150);
  }, [input, sendMessage, buildContextPrefix]);

  const isLoading = messages.length > 0 && messages[messages.length - 1].role === "user";

  const sanitizeText = useCallback((text: string): string => {
    let cleaned = text;
    const systemStartIdx = cleaned.indexOf("[SYSTEM");
    if (systemStartIdx !== -1) {
      const systemEndIdx = cleaned.indexOf("[END SYSTEM]");
      if (systemEndIdx !== -1) {
        cleaned = cleaned.substring(systemEndIdx + 12);
      } else {
        cleaned = cleaned.substring(systemStartIdx);
        const newlineAfterBlock = cleaned.indexOf("\n\n");
        if (newlineAfterBlock !== -1) {
          cleaned = cleaned.substring(newlineAfterBlock + 2);
        }
      }
    }
    cleaned = cleaned.replace(/\[SYSTEM[\s\S]*?\[END SYSTEM\]/gi, "");
    cleaned = cleaned.replace(/\[SYSTEM[^\]]*\]/gi, "");
    cleaned = cleaned.replace(/\[END SYSTEM\]/gi, "");
    return cleaned.trim();
  }, []);

  const renderMessageContent = useCallback((msg: (typeof messages)[number]) => {
    const textParts: string[] = [];

    for (const part of msg.parts) {
      if (part.type === "text" && part.text.trim()) {
        textParts.push(part.text);
      } else if (part.type === "tool") {
        const toolPart = part as any;
        if (toolPart.state === "output-available") {
          continue;
        } else if (toolPart.state === "input-available" || toolPart.state === "input-streaming") {
          textParts.push("⏳ Processing your request...");
        }
      }
    }

    return textParts.join("\n\n");
  }, []);

  const welcomeMessage = useMemo(() => {
    const msgs: Record<string, string> = {
      en: "Hey there! 👋 I'm your Government Connect assistant. Need to pay parking, report an issue, or get service info? Just ask!",
      sw: "Habari! 👋 Mimi ni msaidizi wako wa Government Connect. Unahitaji kulipa parking, kuripoti tatizo, au kupata taarifa? Niambie tu!",
      luo: "Oyawore! 👋 An jakonyigi mar Government Connect. Idwaro chulo parking, ripoto chandruok, kata yudo weche? Mana nyisa!",
      kikuyu: "Wega! 👋 Nĩ ndĩ mũteithia waku wa Government Connect. Ũrenda kũriha parking, riporta thĩĩna, kana ũhoro? Njĩra!",
      kisii: "Mbwayaya! 👋 Ane ne omokonori omoko wa Government Connect. Onoenda gokerera parking, korisia oborogi? Mboria tu!",
      kalenjin: "Chamge! 👋 Ane konetisiet nebo Government Connect. In konai kole parking, ribet chemisiek? Nyis tu!",
      meru: "Wega! 👋 Ndĩ mũteithia waku wa Government Connect. Wendete kuriha parking, riporta mathina? Njira!",
      luhya: "Mwayaya! 👋 Nari omukhonyi owoko wa Government Connect. Oyanza khulipa parking, riportia obulayi? Mboolia fu!",
    };
    return msgs[currentLanguage] || msgs.en;
  }, [currentLanguage]);

  const suggestions = useMemo(() => {
    const s: Record<string, string[]> = {
      en: ["I want to pay parking", "Report a water issue", "I need a business license"],
      sw: ["Nataka kulipa parking", "Ripoti shida ya maji", "Nahitaji leseni ya biashara"],
      luo: ["Adwaro chulo parking", "Ripoto chandruok mar pi", "Adwaro license mar ohala"],
      kikuyu: ["Nĩndageria kũriha parking", "Riporta thĩĩna wa maĩ", "Nĩndageria leseni ya biashara"],
    };
    return s[currentLanguage] || s.en;
  }, [currentLanguage]);

  return (
    <View style={styles.wrapper}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={100}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.length === 0 && (
            <View style={styles.welcomeContainer}>
              <View style={styles.welcomeIconWrap}>
                <Bot size={32} color="#0369A1" />
              </View>
              <Text style={styles.welcomeTitle}>Government Connect</Text>
              <Text style={styles.welcomeSubtitle}>{welcomeMessage}</Text>
              <View style={styles.suggestionsWrap}>
                {suggestions.map((suggestion, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={styles.suggestionChip}
                    onPress={() => setInput(suggestion)}
                    testID={`suggestion-${idx}`}
                  >
                    <Text style={styles.suggestionText}>{suggestion}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {messages.map((msg) => {
            if (msg.role !== "user" && msg.role !== "assistant") return null;

            const content = renderMessageContent(msg);
            if (!content.trim()) return null;

            const isUser = msg.role === "user";
            const displayContent = sanitizeText(content);

            if (!displayContent.trim()) return null;

            return (
              <View
                key={msg.id}
                style={[
                  styles.messageRow,
                  isUser ? styles.messageRowUser : styles.messageRowAi,
                ]}
              >
                <View style={[styles.messageAvatar, isUser ? styles.avatarUser : styles.avatarAi]}>
                  {isUser ? (
                    <UserIcon size={18} color="#FFFFFF" />
                  ) : (
                    <Bot size={18} color="#0369A1" />
                  )}
                </View>
                <View
                  style={[
                    styles.messageBubble,
                    isUser ? styles.messageBubbleUser : styles.messageBubbleAi,
                  ]}
                >
                  <Text
                    style={[
                      styles.messageText,
                      isUser ? styles.messageTextUser : styles.messageTextAi,
                    ]}
                  >
                    {displayContent}
                  </Text>
                </View>
              </View>
            );
          })}

          {isLoading && (
            <View style={[styles.messageRow, styles.messageRowAi]}>
              <View style={[styles.messageAvatar, styles.avatarAi]}>
                <Bot size={18} color="#0369A1" />
              </View>
              <View style={[styles.messageBubble, styles.messageBubbleAi]}>
                <ActivityIndicator size="small" color="#0369A1" />
              </View>
            </View>
          )}

          {error && (
            <View style={styles.errorContainer}>
              <AlertCircle size={16} color="#DC2626" />
              <Text style={styles.errorText}>
                {currentLanguage === "sw" ? "Tatizo limetokea. Jaribu tena." :
                 currentLanguage === "luo" ? "Chandruok otimore. Tem kendo." :
                 "Something went wrong. Please try again."}
              </Text>
            </View>
          )}
        </ScrollView>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder={
              currentLanguage === "sw" ? "Andika ujumbe..." :
              currentLanguage === "luo" ? "Ndik wach..." :
              "Type a message..."
            }
            placeholderTextColor="#9CA3AF"
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={500}
            testID="chat-input"
          />
          <TouchableOpacity
            style={[styles.sendButton, !input.trim() && styles.sendButtonDisabled]}
            onPress={handleSend}
            disabled={!input.trim()}
            testID="send-button"
          >
            <Send size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
      <SignLanguageHelper />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: "#F0F7FF",
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 8,
  },
  welcomeContainer: {
    alignItems: "center",
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  welcomeIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#E0F2FE",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: "700" as const,
    color: "#0C4A6E",
    marginBottom: 6,
  },
  welcomeSubtitle: {
    fontSize: 15,
    color: "#64748B",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 22,
  },
  suggestionsWrap: {
    gap: 10,
    width: "100%",
  },
  suggestionChip: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: "#BAE6FD",
  },
  suggestionText: {
    fontSize: 14,
    color: "#0369A1",
    textAlign: "center",
  },
  messageRow: {
    flexDirection: "row",
    gap: 10,
    maxWidth: "88%",
  },
  messageRowUser: {
    alignSelf: "flex-end",
    flexDirection: "row-reverse",
  },
  messageRowAi: {
    alignSelf: "flex-start",
  },
  messageAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarAi: {
    backgroundColor: "#E0F2FE",
  },
  avatarUser: {
    backgroundColor: "#0369A1",
  },
  messageBubble: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    paddingHorizontal: 14,
  },
  messageBubbleAi: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderTopLeftRadius: 4,
  },
  messageBubbleUser: {
    backgroundColor: "#0369A1",
    borderTopRightRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 22,
  },
  messageTextAi: {
    color: "#1E293B",
  },
  messageTextUser: {
    color: "#FFFFFF",
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
    padding: 12,
    marginTop: 4,
  },
  errorText: {
    fontSize: 13,
    color: "#DC2626",
    flex: 1,
  },
  inputContainer: {
    flexDirection: "row",
    padding: 12,
    paddingHorizontal: 16,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    gap: 10,
    alignItems: "flex-end",
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    maxHeight: 100,
    backgroundColor: "#F8FAFC",
    color: "#1E293B",
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#0369A1",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 1,
  },
  sendButtonDisabled: {
    backgroundColor: "#CBD5E1",
  },
});
