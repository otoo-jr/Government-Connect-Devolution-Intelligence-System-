import React, { useState, useRef } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Animated } from "react-native";
import { useLanguage } from "@/contexts/language-context";
import { Languages, Check, ChevronDown, ChevronUp } from "lucide-react-native";

const languages = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "sw", name: "Swahili", nativeName: "Kiswahili" },
  { code: "luo", name: "Luo", nativeName: "Dholuo" },
  { code: "kikuyu", name: "Kikuyu", nativeName: "Gĩkũyũ" },
  { code: "kisii", name: "Kisii", nativeName: "Ekegusii" },
  { code: "kalenjin", name: "Kalenjin", nativeName: "Kalenjin" },
  { code: "meru", name: "Meru", nativeName: "Kimeru" },
  { code: "luhya", name: "Luhya", nativeName: "Luluhya" },
];

interface LanguageSwitcherProps {
  compact?: boolean;
}

export default function LanguageSwitcher({ compact = false }: LanguageSwitcherProps) {
  const { currentLanguage, changeLanguage } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const animValue = useRef(new Animated.Value(0)).current;

  const currentLang = languages.find(l => l.code === currentLanguage) || languages[0];

  const toggleOpen = () => {
    const toValue = isOpen ? 0 : 1;
    setIsOpen(!isOpen);
    Animated.timing(animValue, {
      toValue,
      duration: 200,
      useNativeDriver: false,
    }).start();
  };

  const handleSelect = (code: string) => {
    changeLanguage(code as any);
    setIsOpen(false);
    Animated.timing(animValue, {
      toValue: 0,
      duration: 150,
      useNativeDriver: false,
    }).start();
  };

  const maxHeight = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 400],
  });

  if (compact) {
    return (
      <View style={styles.compactContainer}>
        <TouchableOpacity style={styles.compactButton} onPress={toggleOpen}>
          <Languages size={18} color="#3B82F6" />
          <Text style={styles.compactText}>{currentLang.code.toUpperCase()}</Text>
          {isOpen ? (
            <ChevronUp size={14} color="#3B82F6" />
          ) : (
            <ChevronDown size={14} color="#3B82F6" />
          )}
        </TouchableOpacity>

        {isOpen && (
          <View style={styles.compactDropdown}>
            <ScrollView style={styles.compactList} nestedScrollEnabled keyboardShouldPersistTaps="handled">
              {languages.map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.compactItem,
                    currentLanguage === lang.code && styles.compactItemActive,
                  ]}
                  onPress={() => handleSelect(lang.code)}
                >
                  <Text style={[
                    styles.compactItemText,
                    currentLanguage === lang.code && styles.compactItemTextActive,
                  ]}>
                    {lang.nativeName}
                  </Text>
                  {currentLanguage === lang.code && (
                    <Check size={16} color="#3B82F6" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Language / Lugha</Text>
      <TouchableOpacity style={styles.selector} onPress={toggleOpen} activeOpacity={0.7}>
        <Languages size={20} color="#6B7280" />
        <Text style={styles.selectorText}>{currentLang.nativeName}</Text>
        {isOpen ? (
          <ChevronUp size={18} color="#6B7280" />
        ) : (
          <ChevronDown size={18} color="#6B7280" />
        )}
      </TouchableOpacity>

      <Animated.View style={[styles.dropdownWrapper, { maxHeight }]}>
        {isOpen && (
          <View style={styles.dropdown}>
            <ScrollView style={styles.languageList} nestedScrollEnabled keyboardShouldPersistTaps="handled">
              {languages.map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.languageItem,
                    currentLanguage === lang.code && styles.languageItemActive,
                  ]}
                  onPress={() => handleSelect(lang.code)}
                >
                  <View style={styles.languageInfo}>
                    <Text style={[
                      styles.languageName,
                      currentLanguage === lang.code && styles.languageNameActive,
                    ]}>
                      {lang.nativeName}
                    </Text>
                    <Text style={styles.languageSubname}>{lang.name}</Text>
                  </View>
                  {currentLanguage === lang.code && (
                    <Check size={20} color="#3B82F6" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
    zIndex: 50,
  },
  label: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#374151",
  },
  selector: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
  },
  selectorText: {
    fontSize: 16,
    color: "#111827",
    flex: 1,
  },
  dropdownWrapper: {
    overflow: "hidden",
  },
  dropdown: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    marginTop: 4,
  },
  languageList: {
    maxHeight: 360,
  },
  languageItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  languageItemActive: {
    backgroundColor: "#EFF6FF",
  },
  languageInfo: {
    flex: 1,
  },
  languageName: {
    fontSize: 15,
    fontWeight: "500" as const,
    color: "#111827",
    marginBottom: 2,
  },
  languageNameActive: {
    fontWeight: "700" as const,
    color: "#3B82F6",
  },
  languageSubname: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  compactContainer: {
    position: "relative" as const,
    zIndex: 50,
  },
  compactButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  compactText: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: "#3B82F6",
  },
  compactDropdown: {
    position: "absolute" as const,
    top: "100%",
    right: 0,
    minWidth: 180,
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginTop: 4,
    zIndex: 999,
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  compactList: {
    maxHeight: 300,
  },
  compactItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  compactItemActive: {
    backgroundColor: "#EFF6FF",
  },
  compactItemText: {
    fontSize: 14,
    fontWeight: "500" as const,
    color: "#111827",
  },
  compactItemTextActive: {
    fontWeight: "700" as const,
    color: "#3B82F6",
  },
});
