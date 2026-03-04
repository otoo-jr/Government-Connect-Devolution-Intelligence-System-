import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput, Modal } from "react-native";
import { useCounty } from "@/contexts/county-context";
import { useLanguage } from "@/contexts/language-context";
import { ChevronDown, Search, MapPin, Check, X } from "lucide-react-native";

interface CountySwitcherProps {
  inline?: boolean;
}

export default function CountySwitcher({ inline = false }: CountySwitcherProps) {
  const { selectedCounty, counties, selectCounty, isLoading } = useCounty();
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredCounties = counties.filter((c: { name: string; region?: string }) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.region || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelect = (countyId: string) => {
    console.log("County selected:", countyId);
    selectCounty(countyId);
    setSearchQuery("");
    setIsOpen(false);
  };

  if (isLoading) {
    return (
      <TouchableOpacity style={styles.triggerInline} disabled>
        <Text style={styles.loadingText}>Loading...</Text>
      </TouchableOpacity>
    );
  }

  return (
    <>
      <TouchableOpacity
        style={inline ? styles.triggerInline : styles.trigger}
        onPress={() => {
          console.log("County switcher opened");
          setIsOpen(true);
        }}
        activeOpacity={0.7}
      >
        {inline ? (
          <>
            <View style={styles.triggerLeft}>
              <MapPin size={18} color="#3B82F6" />
              <Text style={styles.triggerText} numberOfLines={1}>
                {selectedCounty?.name || t("selectCounty")}
              </Text>
            </View>
            <ChevronDown size={18} color="#6B7280" />
          </>
        ) : (
          <>
            <MapPin size={14} color="#FFFFFF" />
            <Text style={styles.triggerSmallText} numberOfLines={1}>
              {selectedCounty?.name || t("selectCounty")}
            </Text>
            <ChevronDown size={14} color="#FFFFFF" />
          </>
        )}
      </TouchableOpacity>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t("selectCounty")}</Text>
              <TouchableOpacity onPress={() => setIsOpen(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <View style={styles.searchRow}>
              <Search size={16} color="#9CA3AF" />
              <TextInput
                style={styles.searchInput}
                placeholder="Search county..."
                placeholderTextColor="#9CA3AF"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            <ScrollView style={styles.modalList}>
              {filteredCounties.map((county: { id: string; name: string; region?: string }) => (
                <TouchableOpacity
                  key={county.id}
                  style={[
                    styles.countyRow,
                    selectedCounty?.id === county.id && styles.countyRowActive,
                  ]}
                  onPress={() => {
                    console.log("County selected in modal:", county.id);
                    handleSelect(county.id);
                  }}
                  activeOpacity={0.6}
                >
                  <View style={styles.countyInfo}>
                    <Text style={[
                      styles.countyName,
                      selectedCounty?.id === county.id && styles.countyNameActive,
                    ]}>
                      {county.name}
                    </Text>
                    <Text style={styles.countyRegion}>{county.region}</Text>
                  </View>
                  {selectedCounty?.id === county.id && (
                    <Check size={18} color="#3B82F6" />
                  )}
                </TouchableOpacity>
              ))}
              {filteredCounties.length === 0 && (
                <View style={styles.emptyRow}>
                  <Text style={styles.emptyText}>No counties found</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}



const styles = StyleSheet.create({
  trigger: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 6,
    gap: 6,
    maxWidth: 140,
  },
  triggerSmallText: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: "#FFFFFF",
    flex: 1,
  },
  triggerInline: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
  },
  triggerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  triggerText: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: "#111827",
    flex: 1,
  },
  loadingText: {
    fontSize: 14,
    color: "#9CA3AF",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    width: "100%",
    maxWidth: 500,
    maxHeight: "80%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: "#111827",
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#111827",
    paddingVertical: 4,
  },
  modalList: {
    maxHeight: 400,
  },
  countyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F9FAFB",
  },
  countyRowActive: {
    backgroundColor: "#EFF6FF",
  },
  countyInfo: {
    flex: 1,
  },
  countyName: {
    fontSize: 15,
    fontWeight: "500" as const,
    color: "#111827",
  },
  countyNameActive: {
    fontWeight: "700" as const,
    color: "#3B82F6",
  },
  countyRegion: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 2,
  },
  emptyRow: {
    padding: 20,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: "#9CA3AF",
  },
});
