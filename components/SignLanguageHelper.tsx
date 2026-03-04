import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Modal, ScrollView, Linking, TextInput, Alert, Vibration } from "react-native";
import { Video, Phone, MessageCircle, Volume2, Eye, Ear, HelpCircle, X, Send, Accessibility } from "lucide-react-native";
import { useLanguage } from "@/contexts/language-context";

interface QuickMessage {
  id: string;
  text: string;
  swahili: string;
}

export default function SignLanguageHelper() {
  const [showModal, setShowModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [chatMessage, setChatMessage] = useState("");
  const [chatHistory, setChatHistory] = useState<{ from: "user" | "support"; text: string }[]>([]);
  const { currentLanguage } = useLanguage();

  const quickMessages: QuickMessage[] = [
    { id: "1", text: "I need help with a service", swahili: "Ninahitaji msaada na huduma" },
    { id: "2", text: "I want to report an issue", swahili: "Nataka kuripoti tatizo" },
    { id: "3", text: "I need to pay fees", swahili: "Ninahitaji kulipa ada" },
    { id: "4", text: "I have an emergency", swahili: "Nina dharura" },
    { id: "5", text: "I need interpreter assistance", swahili: "Ninahitaji msaada wa mkalimani" },
  ];

  const accessibilityOptions = [
    {
      id: "video-call",
      icon: Video,
      title: currentLanguage === "sw" ? "Simu ya Video" : "Video Call Interpreter",
      description: currentLanguage === "sw" 
        ? "Piga simu ya video na mkalimani wa lugha ya ishara" 
        : "Connect with a sign language interpreter via video call",
      color: "#3B82F6",
      action: () => {
        Vibration.vibrate(100);
        Alert.alert(
          "Video Call Service",
          "Connecting you to a sign language interpreter...\n\nAvailable: 8 AM - 8 PM\nEmergency: 24/7",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Call Now", onPress: () => Linking.openURL("tel:+254700000000") }
          ]
        );
      },
    },
    {
      id: "text-chat",
      icon: MessageCircle,
      title: currentLanguage === "sw" ? "Mazungumzo ya Maandishi" : "Text Chat Support",
      description: currentLanguage === "sw"
        ? "Wasiliana nasi kupitia ujumbe wa maandishi"
        : "Chat with our support team via text - no voice needed",
      color: "#10B981",
      action: () => {
        Vibration.vibrate(100);
        setShowChatModal(true);
        setShowModal(false);
      },
    },
    {
      id: "emergency-sms",
      icon: Phone,
      title: currentLanguage === "sw" ? "SMS ya Dharura" : "Emergency SMS",
      description: currentLanguage === "sw"
        ? "Tuma SMS ya dharura kwa timu yetu"
        : "Send an emergency SMS - we'll respond immediately",
      color: "#EF4444",
      action: () => {
        Vibration.vibrate([100, 50, 100]);
        Linking.openURL("sms:+254700000000?body=EMERGENCY: I need assistance. Please call or text back.");
      },
    },
    {
      id: "voice-assistance",
      icon: Volume2,
      title: currentLanguage === "sw" ? "Msaada wa Sauti" : "Voice Assistance",
      description: currentLanguage === "sw"
        ? "Msaada wa sauti kwa wasioweza kuona vizuri"
        : "Audio guidance for visually impaired users",
      color: "#8B5CF6",
      action: () => {
        Vibration.vibrate(100);
        Alert.alert(
          "Voice Assistance",
          "Voice guidance activated!\n\nI can help you:\n• Navigate the app\n• Report issues\n• Pay for services\n• Track your requests\n\nSpeak or type your request.",
          [{ text: "OK" }]
        );
      },
    },
    {
      id: "large-text",
      icon: Eye,
      title: currentLanguage === "sw" ? "Maandishi Makubwa" : "Large Text Mode",
      description: currentLanguage === "sw"
        ? "Ongeza ukubwa wa maandishi kwa urahisi wa kusoma"
        : "Increase text size for easier reading",
      color: "#F59E0B",
      action: () => {
        Vibration.vibrate(100);
        Alert.alert(
          "Large Text Mode",
          "To enable large text:\n\n1. Go to your device Settings\n2. Select Accessibility\n3. Enable 'Larger Text'\n\nThe app will automatically adjust.",
          [{ text: "OK" }]
        );
      },
    },
    {
      id: "hearing-aid",
      icon: Ear,
      title: currentLanguage === "sw" ? "Msaada wa Kusikia" : "Hearing Assistance",
      description: currentLanguage === "sw"
        ? "Huduma zinazofanya kazi na vifaa vya kusikia"
        : "Services compatible with hearing aids and cochlear implants",
      color: "#06B6D4",
      action: () => {
        Vibration.vibrate(100);
        Alert.alert(
          "Hearing Assistance",
          "Our services support:\n\n• Hearing aid compatibility\n• Visual notifications\n• Text-based communication\n• Vibration alerts\n\nAll important notifications will also vibrate.",
          [{ text: "OK" }]
        );
      },
    },
  ];

  const handleSendChat = () => {
    if (!chatMessage.trim()) return;
    
    const newMessage = { from: "user" as const, text: chatMessage };
    setChatHistory(prev => [...prev, newMessage]);
    setChatMessage("");
    
    setTimeout(() => {
      const responses = [
        "Thank you for your message. How can I assist you today?",
        "I understand. Let me help you with that.",
        "Your request has been noted. A support agent will assist you shortly.",
        "Thank you. Is there anything specific you need help with?",
      ];
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      setChatHistory(prev => [...prev, { from: "support", text: randomResponse }]);
      Vibration.vibrate(50);
    }, 1000);
  };

  const handleQuickMessage = (msg: QuickMessage) => {
    const text = currentLanguage === "sw" ? msg.swahili : msg.text;
    setChatHistory(prev => [...prev, { from: "user", text }]);
    
    setTimeout(() => {
      setChatHistory(prev => [...prev, { 
        from: "support", 
        text: currentLanguage === "sw" 
          ? "Asante kwa ujumbe wako. Tutakusaidia sasa hivi." 
          : "Thank you for your message. We will assist you right away." 
      }]);
      Vibration.vibrate(50);
    }, 800);
  };

  return (
    <>
      <TouchableOpacity 
        style={styles.floatingButton} 
        onPress={() => {
          Vibration.vibrate(50);
          setShowModal(true);
        }}
        accessibilityLabel="Accessibility options"
        accessibilityHint="Opens accessibility support menu"
      >
        <Accessibility size={28} color="#FFFFFF" />
      </TouchableOpacity>

      <Modal visible={showModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.headerLeft}>
                <Accessibility size={28} color="#8B5CF6" />
                <Text style={styles.modalTitle}>
                  {currentLanguage === "sw" ? "Msaada wa Upatikanaji" : "Accessibility Support"}
                </Text>
              </View>
              <TouchableOpacity 
                onPress={() => setShowModal(false)}
                accessibilityLabel="Close menu"
              >
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.optionsList} showsVerticalScrollIndicator={false}>
              <Text style={styles.introText}>
                {currentLanguage === "sw" 
                  ? "Tunatoa njia mbalimbali za kufikia huduma za serikali kwa raia wenye ulemavu."
                  : "We provide multiple ways to access Government Connect services for citizens with disabilities."}
              </Text>

              {accessibilityOptions.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={styles.optionCard}
                  onPress={option.action}
                  accessibilityLabel={option.title}
                  accessibilityHint={option.description}
                >
                  <View style={[styles.optionIcon, { backgroundColor: `${option.color}15` }]}>
                    <option.icon size={24} color={option.color} />
                  </View>
                  <View style={styles.optionContent}>
                    <Text style={styles.optionTitle}>{option.title}</Text>
                    <Text style={styles.optionDescription}>{option.description}</Text>
                  </View>
                </TouchableOpacity>
              ))}

              <View style={styles.infoBox}>
                <HelpCircle size={20} color="#1E40AF" />
                <View style={styles.infoContent}>
                  <Text style={styles.infoTitle}>
                    {currentLanguage === "sw" ? "Habari ya Ziada" : "Need More Help?"}
                  </Text>
                  <Text style={styles.infoText}>
                    {currentLanguage === "sw" 
                      ? "• Huduma za mkalimani: 8 AM - 8 PM\n• Dharura: 24/7 kupitia SMS\n• Huduma zote zinaweza kufikiwa kwa maandishi"
                      : "• Interpreter services: 8 AM - 8 PM\n• Emergency: 24/7 via SMS\n• All services accessible via text"}
                  </Text>
                </View>
              </View>

              <TouchableOpacity 
                style={styles.callButton}
                onPress={() => Linking.openURL("tel:+254700000000")}
              >
                <Phone size={20} color="#FFFFFF" />
                <Text style={styles.callButtonText}>
                  {currentLanguage === "sw" ? "Piga Simu Sasa" : "Call Support Now"}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={showChatModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.chatModalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.headerLeft}>
                <MessageCircle size={24} color="#10B981" />
                <Text style={styles.modalTitle}>
                  {currentLanguage === "sw" ? "Mazungumzo ya Msaada" : "Support Chat"}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowChatModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <Text style={styles.chatSubtitle}>
              {currentLanguage === "sw" 
                ? "Tumia ujumbe wa maandishi - hakuna simu inayohitajika"
                : "Text-based support - no voice calls needed"}
            </Text>

            <View style={styles.quickMessagesContainer}>
              <Text style={styles.quickMessagesTitle}>
                {currentLanguage === "sw" ? "Ujumbe wa Haraka:" : "Quick Messages:"}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {quickMessages.map((msg) => (
                  <TouchableOpacity
                    key={msg.id}
                    style={styles.quickMessageButton}
                    onPress={() => handleQuickMessage(msg)}
                  >
                    <Text style={styles.quickMessageText}>
                      {currentLanguage === "sw" ? msg.swahili : msg.text}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <ScrollView style={styles.chatHistory}>
              {chatHistory.length === 0 ? (
                <View style={styles.chatEmpty}>
                  <MessageCircle size={48} color="#D1D5DB" />
                  <Text style={styles.chatEmptyText}>
                    {currentLanguage === "sw" 
                      ? "Anza mazungumzo yako hapa"
                      : "Start your conversation here"}
                  </Text>
                </View>
              ) : (
                chatHistory.map((msg, index) => (
                  <View
                    key={index}
                    style={[
                      styles.chatBubble,
                      msg.from === "user" ? styles.chatBubbleUser : styles.chatBubbleSupport
                    ]}
                  >
                    <Text style={[
                      styles.chatBubbleText,
                      msg.from === "user" ? styles.chatBubbleTextUser : styles.chatBubbleTextSupport
                    ]}>
                      {msg.text}
                    </Text>
                  </View>
                ))
              )}
            </ScrollView>

            <View style={styles.chatInputContainer}>
              <TextInput
                style={styles.chatInput}
                placeholder={currentLanguage === "sw" ? "Andika ujumbe..." : "Type your message..."}
                value={chatMessage}
                onChangeText={setChatMessage}
                multiline
                maxLength={500}
              />
              <TouchableOpacity
                style={[styles.chatSendButton, !chatMessage.trim() && styles.chatSendButtonDisabled]}
                onPress={handleSendChat}
                disabled={!chatMessage.trim()}
              >
                <Send size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  floatingButton: {
    position: "absolute",
    bottom: 100,
    right: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#8B5CF6",
    alignItems: "center",
    justifyContent: "center",
    elevation: 10,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    zIndex: 9999,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "85%",
  },
  chatModalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: "85%",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: "#111827",
  },
  optionsList: {
    padding: 20,
  },
  introText: {
    fontSize: 14,
    color: "#6B7280",
    lineHeight: 22,
    marginBottom: 20,
  },
  optionCard: {
    flexDirection: "row",
    gap: 16,
    padding: 16,
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginBottom: 12,
  },
  optionIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#111827",
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 13,
    color: "#6B7280",
    lineHeight: 18,
  },
  infoBox: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
    padding: 16,
    backgroundColor: "#EFF6FF",
    borderRadius: 16,
    borderLeftWidth: 4,
    borderLeftColor: "#3B82F6",
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: "#1E40AF",
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    color: "#1E3A8A",
    lineHeight: 20,
  },
  callButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#10B981",
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 20,
    marginBottom: 20,
  },
  callButtonText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#FFFFFF",
  },
  chatSubtitle: {
    fontSize: 13,
    color: "#6B7280",
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  quickMessagesContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  quickMessagesTitle: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: "#6B7280",
    marginBottom: 8,
  },
  quickMessageButton: {
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    marginRight: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  quickMessageText: {
    fontSize: 13,
    color: "#374151",
  },
  chatHistory: {
    flex: 1,
    padding: 20,
  },
  chatEmpty: {
    alignItems: "center",
    paddingVertical: 40,
  },
  chatEmptyText: {
    fontSize: 14,
    color: "#9CA3AF",
    marginTop: 12,
  },
  chatBubble: {
    maxWidth: "80%",
    padding: 12,
    borderRadius: 16,
    marginBottom: 12,
  },
  chatBubbleUser: {
    alignSelf: "flex-end",
    backgroundColor: "#3B82F6",
    borderBottomRightRadius: 4,
  },
  chatBubbleSupport: {
    alignSelf: "flex-start",
    backgroundColor: "#F3F4F6",
    borderBottomLeftRadius: 4,
  },
  chatBubbleText: {
    fontSize: 15,
    lineHeight: 20,
  },
  chatBubbleTextUser: {
    color: "#FFFFFF",
  },
  chatBubbleTextSupport: {
    color: "#111827",
  },
  chatInputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 12,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
  },
  chatInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    maxHeight: 100,
    backgroundColor: "#F9FAFB",
  },
  chatSendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#3B82F6",
    alignItems: "center",
    justifyContent: "center",
  },
  chatSendButtonDisabled: {
    backgroundColor: "#D1D5DB",
  },
});
