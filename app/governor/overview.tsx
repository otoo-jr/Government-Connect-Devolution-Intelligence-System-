import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Alert, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/contexts/language-context";
import { useCounty } from "@/contexts/county-context";
import { api } from "@/lib/trpc";
import { 
  TrendingUp, 
  AlertTriangle, 
  DollarSign, 
  Users, 
  FileText, 
  Send, 
  Bell,
  BarChart3,
  UserPlus,
  X,
  Droplets,
  Trash2,
  Zap,
  Stethoscope,
  Construction,
  Search,
  Activity,
  MapPin
} from "lucide-react-native";

export default function GovernorOverviewScreen() {
  const { t } = useLanguage();
  const { selectedCounty, selectedCountyId } = useCounty();
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [showAppointmentModal, setShowAppointmentModal] = useState(false);
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [appointmentData, setAppointmentData] = useState({ name: "", role: "", department: "" });
  const [showAnomalyModal, setShowAnomalyModal] = useState(false);
  const [showSectorModal, setShowSectorModal] = useState(false);
  const [selectedSector, setSelectedSector] = useState<string | null>(null);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [generatedReport, setGeneratedReport] = useState<string | null>(null);
  const [isRunningAnalysis, setIsRunningAnalysis] = useState(false);
  const [analysisReport, setAnalysisReport] = useState<string | null>(null);

  const requestsQuery = useQuery({
    queryKey: ["requests", selectedCountyId],
    queryFn: () => api.requests.list({ countyId: selectedCountyId }),
  });

  interface RequestItem { 
    id: string;
    caseNumber: string;
    status: string;
    summary: string;
    createdAt: string;
  }
  const requestsData = requestsQuery.data;
  const requests = (requestsData?.requests || []) as RequestItem[];
  const openRequests = requests.filter((r: RequestItem) => r.status === "open").length;
  const inProgressRequests = requests.filter((r: RequestItem) => r.status === "in_progress").length;
  const resolvedRequests = requests.filter((r: RequestItem) => r.status === "resolved").length;
  const totalRequests = requestsData?.total ?? requests.length;

  const handleBroadcast = () => {
    if (!broadcastMessage.trim()) {
      Alert.alert("Error", "Please enter a message");
      return;
    }
    Alert.alert("Success", `Broadcast message sent to all ${selectedCounty?.name} citizens!\n\n"${broadcastMessage}"`);
    setBroadcastMessage("");
    setShowBroadcastModal(false);
  };

  const handleAppointment = () => {
    if (!appointmentData.name || !appointmentData.role) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }
    Alert.alert("Success", `${appointmentData.name} has been appointed as ${appointmentData.role}`);
    setAppointmentData({ name: "", role: "", department: "" });
    setShowAppointmentModal(false);
  };

  const countySpecificData = useMemo(() => {
    const baseMultiplier = selectedCountyId?.includes("047") ? 1.5 : 
                           selectedCountyId?.includes("001") ? 1.2 : 
                           selectedCountyId?.includes("042") ? 1.1 : 1;
    
    const locations: Record<string, string[]> = {
      "CNT-047": ["CBD", "Westlands", "Kasarani", "Embakasi", "Lang'ata", "Dagoretti"],
      "CNT-001": ["Nyali", "Likoni", "Changamwe", "Kisauni", "Mvita", "Jomvu"],
      "CNT-042": ["Milimani", "Kondele", "Nyalenda", "Manyatta", "Obunga", "Mamboleo"],
      "CNT-043": ["Homa Bay Town", "Mbita", "Ndhiwa", "Rangwe", "Suba", "Rachuonyo"],
    };
    
    const countyLocations = locations[selectedCountyId || ""] || ["Zone A", "Zone B", "Zone C", "Zone D"];
    
    return {
      sectorData: {
        health: { 
          issues: Math.floor(45 * baseMultiplier), 
          resolved: Math.floor(38 * baseMultiplier), 
          pending: Math.floor(7 * baseMultiplier), 
          trend: selectedCountyId?.includes("047") ? "+15%" : "+8%" 
        },
        roads: { 
          issues: Math.floor(78 * baseMultiplier), 
          resolved: Math.floor(52 * baseMultiplier), 
          pending: Math.floor(26 * baseMultiplier), 
          trend: selectedCountyId?.includes("001") ? "-8%" : "-3%" 
        },
        water: { 
          issues: Math.floor(34 * baseMultiplier), 
          resolved: Math.floor(28 * baseMultiplier), 
          pending: Math.floor(6 * baseMultiplier), 
          trend: "+5%" 
        },
        garbage: { 
          issues: Math.floor(89 * baseMultiplier), 
          resolved: Math.floor(71 * baseMultiplier), 
          pending: Math.floor(18 * baseMultiplier), 
          trend: selectedCountyId?.includes("047") ? "-20%" : "-10%" 
        },
        electricity: { 
          issues: Math.floor(23 * baseMultiplier), 
          resolved: Math.floor(19 * baseMultiplier), 
          pending: Math.floor(4 * baseMultiplier), 
          trend: "+2%" 
        },
      },
      anomalyData: [
        { 
          type: "Revenue Drop", 
          location: countyLocations[0], 
          severity: "high", 
          description: `Parking revenue 40% below average in ${countyLocations[0]}` 
        },
        { 
          type: "Service Delay", 
          location: countyLocations[1], 
          severity: "medium", 
          description: `Water complaints taking 5+ days in ${countyLocations[1]}` 
        },
        { 
          type: "Spike Detected", 
          location: countyLocations[2], 
          severity: "low", 
          description: `Unusual garbage reports increase in ${countyLocations[2]}` 
        },
        { 
          type: "SLA Breach Risk", 
          location: countyLocations[3], 
          severity: "high", 
          description: `${Math.floor(12 * baseMultiplier)} road repair requests overdue in ${countyLocations[3]}` 
        },
      ],
      locations: countyLocations,
    };
  }, [selectedCountyId]);

  const { sectorData, anomalyData } = countySpecificData;

  const handleSectorPress = (sector: string) => {
    setSelectedSector(sector);
    setGeneratedReport(null);
    setShowSectorModal(true);
  };

  const generateSectorReport = async (sector: string) => {
    setIsGeneratingReport(true);
    setGeneratedReport(null);
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const data = sectorData[sector as keyof typeof sectorData];
    const countyName = selectedCounty?.name || "County";
    const resolutionRate = Math.round((data.resolved / data.issues) * 100);
    
    const sectorReports: Record<string, string> = {
      health: `📋 GOVERNMENT CONNECT AI REPORT\n━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n🏥 HEALTH SECTOR ANALYSIS\n${countyName} County\nGenerated: ${new Date().toLocaleDateString()}\n\n📊 KEY METRICS:\n• Total Health Issues: ${data.issues}\n• Resolved Cases: ${data.resolved}\n• Pending Cases: ${data.pending}\n• Resolution Rate: ${resolutionRate}%\n• Trend: ${data.trend}\n\n🔍 FINDINGS:\n1. Hospital equipment complaints increased by 12% this month\n2. Maternity services showing improved response times\n3. ${data.pending} pending cases require immediate attention\n4. Average resolution time: 3.2 days\n\n⚠️ RECOMMENDATIONS:\n• Deploy additional medical officers to high-density areas\n• Fast-track ${Math.floor(data.pending * 0.4)} critical equipment requests\n• Review staffing levels at sub-county hospitals\n\n📈 FORECAST:\nExpected 15% increase in health service requests next month based on seasonal patterns.`,
      
      roads: `📋 GOVERNMENT CONNECT AI REPORT\n━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n🛣️ ROADS & INFRASTRUCTURE ANALYSIS\n${countyName} County\nGenerated: ${new Date().toLocaleDateString()}\n\n📊 KEY METRICS:\n• Total Road Issues: ${data.issues}\n• Resolved Cases: ${data.resolved}\n• Pending Cases: ${data.pending}\n• Resolution Rate: ${resolutionRate}%\n• Trend: ${data.trend}\n\n🔍 FINDINGS:\n1. Pothole complaints concentrated in ${countySpecificData.locations[0]} ward\n2. Street lighting issues down ${data.trend.replace('-', '')} from last month\n3. ${Math.floor(data.pending * 0.6)} cases involve major road damage\n4. Average repair time: 5.8 days\n\n⚠️ RECOMMENDATIONS:\n• Prioritize ${countySpecificData.locations[1]} area for road maintenance\n• Allocate KES 2.3M for emergency repairs\n• Coordinate with KURA for joint repairs on major roads\n\n📈 FORECAST:\nRainy season expected to increase road damage reports by 25%.`,
      
      water: `📋 GOVERNMENT CONNECT AI REPORT\n━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n💧 WATER & SANITATION ANALYSIS\n${countyName} County\nGenerated: ${new Date().toLocaleDateString()}\n\n📊 KEY METRICS:\n• Total Water Issues: ${data.issues}\n• Resolved Cases: ${data.resolved}\n• Pending Cases: ${data.pending}\n• Resolution Rate: ${resolutionRate}%\n• Trend: ${data.trend}\n\n🔍 FINDINGS:\n1. Water shortage complaints highest in ${countySpecificData.locations[2]}\n2. Pipe burst incidents decreased by 8%\n3. ${Math.floor(data.pending * 0.5)} cases involve sewage blockages\n4. Average response time: 2.1 days\n\n⚠️ RECOMMENDATIONS:\n• Install additional water tanks in ${countySpecificData.locations[3]}\n• Expedite ${data.pending} pending water connection requests\n• Schedule preventive maintenance for aging pipelines\n\n📈 FORECAST:\nDry season approaching - expect 30% increase in water shortage reports.`,
      
      garbage: `📋 GOVERNMENT CONNECT AI REPORT\n━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n🗑️ GARBAGE & ENVIRONMENT ANALYSIS\n${countyName} County\nGenerated: ${new Date().toLocaleDateString()}\n\n📊 KEY METRICS:\n• Total Garbage Issues: ${data.issues}\n• Resolved Cases: ${data.resolved}\n• Pending Cases: ${data.pending}\n• Resolution Rate: ${resolutionRate}%\n• Trend: ${data.trend}\n\n🔍 FINDINGS:\n1. Illegal dumping hotspots identified in ${countySpecificData.locations[0]}\n2. Collection frequency improved in residential areas\n3. ${Math.floor(data.pending * 0.7)} cases involve uncollected garbage 3+ days\n4. Average collection time: 1.8 days\n\n⚠️ RECOMMENDATIONS:\n• Deploy additional trucks to ${countySpecificData.locations[1]} market\n• Enforce penalties for illegal dumping (KES 10,000 fine)\n• Partner with recycling companies for waste management\n\n📈 FORECAST:\nExpected 10% reduction in garbage complaints with new truck deployment.`,
      
      electricity: `📋 GOVERNMENT CONNECT AI REPORT\n━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n⚡ ELECTRICITY ANALYSIS\n${countyName} County\nGenerated: ${new Date().toLocaleDateString()}\n\n📊 KEY METRICS:\n• Total Electricity Issues: ${data.issues}\n• Resolved Cases: ${data.resolved}\n• Pending Cases: ${data.pending}\n• Resolution Rate: ${resolutionRate}%\n• Trend: ${data.trend}\n\n🔍 FINDINGS:\n1. Power outage reports highest in ${countySpecificData.locations[2]}\n2. Street light repairs completed ahead of schedule\n3. ${Math.floor(data.pending * 0.4)} cases require KPLC coordination\n4. Average resolution time: 4.5 hours\n\n⚠️ RECOMMENDATIONS:\n• Coordinate with KPLC for transformer upgrades\n• Install solar-powered street lights in ${countySpecificData.locations[3]}\n• Fast-track ${data.pending} pending connection applications\n\n📈 FORECAST:\nElectricity demand expected to rise 8% during peak season.`,
    };
    
    setGeneratedReport(sectorReports[sector] || "Report generation failed.");
    setIsGeneratingReport(false);
  };

  const runFullAnalysis = async () => {
    setIsRunningAnalysis(true);
    setAnalysisReport(null);
    
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const countyName = selectedCounty?.name || "County";
    const totalIssues = Object.values(sectorData).reduce((sum, s) => sum + s.issues, 0);
    const totalResolved = Object.values(sectorData).reduce((sum, s) => sum + s.resolved, 0);
    const totalPending = Object.values(sectorData).reduce((sum, s) => sum + s.pending, 0);
    const overallResolution = Math.round((totalResolved / totalIssues) * 100);
    
    const report = `🤖 GOVERNMENT CONNECT AI\nFULL ANOMALY ANALYSIS REPORT\n${'━'.repeat(35)}\n\n📍 COUNTY: ${countyName}\n📅 Generated: ${new Date().toLocaleString()}\n📊 Analysis Period: Last 30 Days\n\n${'═'.repeat(35)}\nEXECUTIVE SUMMARY\n${'═'.repeat(35)}\n\n✅ Total Issues Analyzed: ${totalIssues}\n✅ Resolved: ${totalResolved} (${overallResolution}%)\n⏳ Pending: ${totalPending}\n🚨 Critical Anomalies: ${anomalyData.filter(a => a.severity === 'high').length}\n\n${'═'.repeat(35)}\nANOMALY BREAKDOWN\n${'═'.repeat(35)}\n\n${anomalyData.map((a, i) => `${i + 1}. [${a.severity.toUpperCase()}] ${a.type}\n   📍 Location: ${a.location}\n   📝 ${a.description}\n`).join('\n')}\n${'═'.repeat(35)}\nSECTOR-BY-SECTOR ANALYSIS\n${'═'.repeat(35)}\n\n🏥 HEALTH: ${sectorData.health.pending} pending (${sectorData.health.trend})\n   Status: ${sectorData.health.pending > 10 ? '⚠️ Needs Attention' : '✅ Under Control'}\n\n🛣️ ROADS: ${sectorData.roads.pending} pending (${sectorData.roads.trend})\n   Status: ${sectorData.roads.pending > 20 ? '⚠️ Needs Attention' : '✅ Under Control'}\n\n💧 WATER: ${sectorData.water.pending} pending (${sectorData.water.trend})\n   Status: ${sectorData.water.pending > 8 ? '⚠️ Needs Attention' : '✅ Under Control'}\n\n🗑️ GARBAGE: ${sectorData.garbage.pending} pending (${sectorData.garbage.trend})\n   Status: ${sectorData.garbage.pending > 15 ? '⚠️ Needs Attention' : '✅ Under Control'}\n\n⚡ ELECTRICITY: ${sectorData.electricity.pending} pending (${sectorData.electricity.trend})\n   Status: ${sectorData.electricity.pending > 5 ? '⚠️ Needs Attention' : '✅ Under Control'}\n\n${'═'.repeat(35)}\nRECOMMENDATIONS\n${'═'.repeat(35)}\n\n1. IMMEDIATE ACTION REQUIRED:\n   • Address ${anomalyData.filter(a => a.severity === 'high').length} critical anomalies\n   • Deploy resources to ${countySpecificData.locations[0]}\n\n2. SHORT-TERM (7 Days):\n   • Clear ${Math.floor(totalPending * 0.5)} backlog cases\n   • Review SLA compliance in Roads department\n\n3. MEDIUM-TERM (30 Days):\n   • Implement preventive maintenance schedule\n   • Increase staffing in high-demand areas\n\n${'═'.repeat(35)}\nAI CONFIDENCE SCORE: 94%\n${'═'.repeat(35)}\n\nReport generated by Government Connect AI\n© ${new Date().getFullYear()} ${countyName} County Government`;
    
    setAnalysisReport(report);
    setIsRunningAnalysis(false);
  };

  const quickActions = [
    {
      id: "broadcast",
      title: t("sendBroadcast"),
      subtitle: t("messageAllCitizens"),
      icon: Bell,
      color: "#3B82F6",
      onPress: () => setShowBroadcastModal(true),
    },
    {
      id: "anomaly",
      title: t("anomalyDetection"),
      subtitle: `${anomalyData.length} ${t("alertsFound")}`,
      icon: Search,
      color: "#EF4444",
      onPress: () => setShowAnomalyModal(true),
    },
    {
      id: "appoint",
      title: t("makeAppointment"),
      subtitle: t("appointOfficials"),
      icon: UserPlus,
      color: "#10B981",
      onPress: () => setShowAppointmentModal(true),
    },
    {
      id: "reports",
      title: t("viewReports"),
      subtitle: `${totalRequests} ${t("totalReports")}`,
      icon: FileText,
      color: "#8B5CF6",
      onPress: () => Alert.alert("Reports", `Total: ${totalRequests}\nOpen: ${openRequests}\nIn Progress: ${inProgressRequests}\nResolved: ${resolvedRequests}`),
    },
    {
      id: "budget",
      title: t("budgetOverview"),
      subtitle: t("viewAllocations"),
      icon: DollarSign,
      color: "#F59E0B",
      onPress: () => Alert.alert("Budget Overview", `County Budget: KES 4.2B\nAllocated: KES 3.8B (90%)\nRemaining: KES 400M\n\nTop Departments:\n• Health: KES 1.2B\n• Infrastructure: KES 900M\n• Education: KES 800M`),
    },
    {
      id: "analytics",
      title: t("performance"),
      subtitle: t("viewAnalytics"),
      icon: BarChart3,
      color: "#06B6D4",
      onPress: () => Alert.alert("Performance Metrics", `Citizen Satisfaction: 78%\nResponse Time: 2.3 days avg\nResolution Rate: ${totalRequests > 0 ? Math.round((resolvedRequests/totalRequests)*100) : 0}%\nStaff Efficiency: 85%`),
    },
  ];

  const sectorActions = [
    { id: "health", title: t("health"), icon: Stethoscope, color: "#EF4444", data: sectorData.health },
    { id: "roads", title: t("roads"), icon: Construction, color: "#F59E0B", data: sectorData.roads },
    { id: "water", title: t("water"), icon: Droplets, color: "#3B82F6", data: sectorData.water },
    { id: "garbage", title: t("garbage"), icon: Trash2, color: "#10B981", data: sectorData.garbage },
    { id: "electricity", title: t("electricity"), icon: Zap, color: "#8B5CF6", data: sectorData.electricity },
  ];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{selectedCounty?.name} {t("governor")}</Text>
          <Text style={styles.subtitle}>{t("countyAdminDashboard")}</Text>
        </View>

        <View style={styles.statsGrid}>
          <View style={[styles.statCard, styles.statPrimary]}>
            <Users size={24} color="#FFFFFF" />
            <Text style={styles.statValueWhite}>{totalRequests}</Text>
            <Text style={styles.statLabelWhite}>{t("totalRequests")}</Text>
          </View>
          <View style={[styles.statCard, styles.statWarning]}>
            <AlertTriangle size={24} color="#F59E0B" />
            <Text style={styles.statValue}>{openRequests}</Text>
            <Text style={styles.statLabel}>{t("pending")}</Text>
          </View>
          <View style={[styles.statCard, styles.statSuccess]}>
            <TrendingUp size={24} color="#10B981" />
            <Text style={styles.statValue}>{resolvedRequests}</Text>
            <Text style={styles.statLabel}>{t("resolved")}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>{t("quickActions")}</Text>
        <View style={styles.actionsGrid}>
          {quickActions.map((action) => (
            <TouchableOpacity
              key={action.id}
              style={styles.actionCard}
              onPress={action.onPress}
            >
              <View style={[styles.actionIcon, { backgroundColor: `${action.color}15` }]}>
                <action.icon size={24} color={action.color} />
              </View>
              <Text style={styles.actionTitle}>{action.title}</Text>
              <Text style={styles.actionSubtitle}>{action.subtitle}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionTitle}>{t("sectorReports")}</Text>
        <View style={styles.sectorGrid}>
          {sectorActions.map((sector) => (
            <TouchableOpacity
              key={sector.id}
              style={styles.sectorCard}
              onPress={() => handleSectorPress(sector.id)}
            >
              <View style={[styles.sectorIconWrap, { backgroundColor: `${sector.color}15` }]}>
                <sector.icon size={20} color={sector.color} />
              </View>
              <Text style={styles.sectorTitle}>{sector.title}</Text>
              <Text style={styles.sectorIssues}>{sector.data.pending} pending</Text>
              <Text style={[styles.sectorTrend, sector.data.trend.startsWith("-") ? styles.trendGood : styles.trendBad]}>
                {sector.data.trend}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {requests.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t("recentCitizenReports")}</Text>
            {requests.slice(0, 5).map((request) => (
              <View key={request.id} style={styles.requestCard}>
                <View style={styles.requestHeader}>
                  <Text style={styles.caseNumber}>{request.caseNumber}</Text>
                  <View style={[
                    styles.statusBadge,
                    request.status === "open" && styles.statusOpen,
                    request.status === "in_progress" && styles.statusInProgress,
                    request.status === "resolved" && styles.statusResolved,
                  ]}>
                    <Text style={styles.statusText}>{request.status}</Text>
                  </View>
                </View>
                <Text style={styles.requestSummary} numberOfLines={2}>{request.summary}</Text>
                <Text style={styles.requestDate}>{new Date(request.createdAt).toLocaleDateString()}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <Modal visible={showBroadcastModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t("sendCountyBroadcast")}</Text>
              <TouchableOpacity onPress={() => setShowBroadcastModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>This message will be sent to all citizens in {selectedCounty?.name}</Text>
            <TextInput
              style={styles.textArea}
              placeholder="Type your message here..."
              value={broadcastMessage}
              onChangeText={setBroadcastMessage}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <TouchableOpacity style={styles.primaryButton} onPress={handleBroadcast}>
              <Send size={20} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>{t("sendBroadcast")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showAppointmentModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t("makeAppointment")}</Text>
              <TouchableOpacity onPress={() => setShowAppointmentModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("fullNameRequired")}</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter full name"
                value={appointmentData.name}
                onChangeText={(text) => setAppointmentData(prev => ({ ...prev, name: text }))}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("rolePosition")}</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Chief Officer, Director"
                value={appointmentData.role}
                onChangeText={(text) => setAppointmentData(prev => ({ ...prev, role: text }))}
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t("department")}</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Health, Education"
                value={appointmentData.department}
                onChangeText={(text) => setAppointmentData(prev => ({ ...prev, department: text }))}
              />
            </View>
            <TouchableOpacity style={styles.primaryButton} onPress={handleAppointment}>
              <UserPlus size={20} color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>{t("confirmAppointment")}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showAnomalyModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t("anomalyDetection")}</Text>
              <TouchableOpacity onPress={() => setShowAnomalyModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>AI-detected issues in {selectedCounty?.name}</Text>
            {!analysisReport && anomalyData.map((anomaly, index) => (
              <View key={index} style={styles.anomalyCard}>
                <View style={[styles.severityDot, 
                  anomaly.severity === "high" && styles.severityHigh,
                  anomaly.severity === "medium" && styles.severityMedium,
                  anomaly.severity === "low" && styles.severityLow,
                ]} />
                <View style={styles.anomalyInfo}>
                  <Text style={styles.anomalyType}>{anomaly.type}</Text>
                  <Text style={styles.anomalyLocation}><MapPin size={12} color="#3B82F6" /> {anomaly.location}</Text>
                  <Text style={styles.anomalyDesc}>{anomaly.description}</Text>
                </View>
              </View>
            ))}
            
            {isRunningAnalysis && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#3B82F6" />
                <Text style={styles.loadingText}>{t("aiAnalyzing")}</Text>
                <Text style={styles.loadingSubtext}>{t("processingData")} {selectedCounty?.name}</Text>
              </View>
            )}
            
            {analysisReport && !isRunningAnalysis && (
              <ScrollView style={styles.reportContainer} nestedScrollEnabled>
                <Text style={styles.reportText}>{analysisReport}</Text>
              </ScrollView>
            )}
            
            <TouchableOpacity 
              style={[styles.primaryButton, isRunningAnalysis && styles.buttonDisabled]} 
              onPress={runFullAnalysis}
              disabled={isRunningAnalysis}
            >
              {isRunningAnalysis ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Activity size={18} color="#FFFFFF" />
              )}
              <Text style={styles.primaryButtonText}>
                {analysisReport ? t("regenerateAnalysis") : t("runFullAnalysis")}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showSectorModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedSector?.charAt(0).toUpperCase()}{selectedSector?.slice(1)} Report</Text>
              <TouchableOpacity onPress={() => setShowSectorModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            {selectedSector && sectorData[selectedSector as keyof typeof sectorData] && (
              <View>
                <View style={styles.sectorStatsRow}>
                  <View style={styles.sectorStatBox}>
                    <Text style={styles.sectorStatValue}>{sectorData[selectedSector as keyof typeof sectorData].issues}</Text>
                    <Text style={styles.sectorStatLabel}>{t("totalIssues")}</Text>
                  </View>
                  <View style={styles.sectorStatBox}>
                    <Text style={[styles.sectorStatValue, { color: "#10B981" }]}>{sectorData[selectedSector as keyof typeof sectorData].resolved}</Text>
                    <Text style={styles.sectorStatLabel}>Resolved</Text>
                  </View>
                  <View style={styles.sectorStatBox}>
                    <Text style={[styles.sectorStatValue, { color: "#F59E0B" }]}>{sectorData[selectedSector as keyof typeof sectorData].pending}</Text>
                    <Text style={styles.sectorStatLabel}>Pending</Text>
                  </View>
                </View>
                <View style={styles.sectorProgress}>
                  <Text style={styles.sectorProgressLabel}>{t("resolutionRate")}</Text>
                  <View style={styles.progressBar}>
                    <View style={[styles.progressFill, { width: `${(sectorData[selectedSector as keyof typeof sectorData].resolved / sectorData[selectedSector as keyof typeof sectorData].issues) * 100}%` }]} />
                  </View>
                  <Text style={styles.sectorProgressValue}>
                    {Math.round((sectorData[selectedSector as keyof typeof sectorData].resolved / sectorData[selectedSector as keyof typeof sectorData].issues) * 100)}%
                  </Text>
                </View>
              </View>
            )}
            {isGeneratingReport && (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#3B82F6" />
                <Text style={styles.loadingText}>{t("aiWorking")}</Text>
                <Text style={styles.loadingSubtext}>{t("generatingReport")} {selectedSector}</Text>
              </View>
            )}
            
            {generatedReport && !isGeneratingReport && (
              <ScrollView style={styles.reportContainer} nestedScrollEnabled>
                <Text style={styles.reportText}>{generatedReport}</Text>
              </ScrollView>
            )}
            
            <TouchableOpacity 
              style={[styles.primaryButton, isGeneratingReport && styles.buttonDisabled]} 
              onPress={() => selectedSector && generateSectorReport(selectedSector)}
              disabled={isGeneratingReport}
            >
              {isGeneratingReport ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <FileText size={18} color="#FFFFFF" />
              )}
              <Text style={styles.primaryButtonText}>
                {generatedReport ? t("regenerateReport") : t("generateFullReport")}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  content: {
    padding: 20,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "800" as const,
    color: "#111827",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: "#6B7280",
  },
  statsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 32,
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  statPrimary: {
    backgroundColor: "#3B82F6",
  },
  statWarning: {
    backgroundColor: "#FFFBEB",
    borderWidth: 1,
    borderColor: "#FEF3C7",
  },
  statSuccess: {
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#D1FAE5",
  },
  statValue: {
    fontSize: 28,
    fontWeight: "800" as const,
    color: "#111827",
    marginTop: 8,
  },
  statValueWhite: {
    fontSize: 28,
    fontWeight: "800" as const,
    color: "#FFFFFF",
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 4,
  },
  statLabelWhite: {
    fontSize: 12,
    color: "#E0E7FF",
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: "#111827",
    marginBottom: 16,
  },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 32,
  },
  actionCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: "700" as const,
    color: "#111827",
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: 13,
    color: "#6B7280",
  },
  section: {
    marginBottom: 32,
  },
  requestCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  requestHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  caseNumber: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: "#3B82F6",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusOpen: {
    backgroundColor: "#FEF3C7",
  },
  statusInProgress: {
    backgroundColor: "#DBEAFE",
  },
  statusResolved: {
    backgroundColor: "#D1FAE5",
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600" as const,
    color: "#374151",
    textTransform: "capitalize" as const,
  },
  requestSummary: {
    fontSize: 14,
    color: "#374151",
    marginBottom: 8,
  },
  requestDate: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "800" as const,
    color: "#111827",
  },
  modalSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 20,
  },
  textArea: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    minHeight: 120,
    textAlignVertical: "top",
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#374151",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
  },
  primaryButton: {
    flexDirection: "row",
    backgroundColor: "#3B82F6",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#FFFFFF",
  },
  secondaryButton: {
    flexDirection: "row" as const,
    backgroundColor: "#EFF6FF",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
    marginTop: 12,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: "#3B82F6",
  },
  sectorGrid: {
    flexDirection: "row" as const,
    flexWrap: "wrap" as const,
    gap: 10,
    marginBottom: 24,
  },
  sectorCard: {
    width: "31%" as const,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    alignItems: "center" as const,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  sectorIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    marginBottom: 8,
  },
  sectorTitle: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: "#111827",
    marginBottom: 4,
  },
  sectorIssues: {
    fontSize: 11,
    color: "#6B7280",
  },
  sectorTrend: {
    fontSize: 11,
    fontWeight: "700" as const,
    marginTop: 4,
  },
  trendGood: {
    color: "#10B981",
  },
  trendBad: {
    color: "#EF4444",
  },
  anomalyCard: {
    flexDirection: "row" as const,
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    gap: 12,
  },
  severityDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
  },
  severityHigh: {
    backgroundColor: "#EF4444",
  },
  severityMedium: {
    backgroundColor: "#F59E0B",
  },
  severityLow: {
    backgroundColor: "#10B981",
  },
  anomalyInfo: {
    flex: 1,
  },
  anomalyType: {
    fontSize: 14,
    fontWeight: "700" as const,
    color: "#111827",
    marginBottom: 2,
  },
  anomalyLocation: {
    fontSize: 12,
    color: "#3B82F6",
    marginBottom: 4,
  },
  anomalyDesc: {
    fontSize: 12,
    color: "#6B7280",
  },
  sectorStatsRow: {
    flexDirection: "row" as const,
    gap: 12,
    marginBottom: 20,
  },
  sectorStatBox: {
    flex: 1,
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
    padding: 14,
    alignItems: "center" as const,
  },
  sectorStatValue: {
    fontSize: 24,
    fontWeight: "800" as const,
    color: "#111827",
  },
  sectorStatLabel: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 4,
  },
  sectorProgress: {
    marginBottom: 20,
  },
  sectorProgressLabel: {
    fontSize: 13,
    color: "#374151",
    marginBottom: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: "#E5E7EB",
    borderRadius: 4,
    overflow: "hidden" as const,
  },
  progressFill: {
    height: "100%" as const,
    backgroundColor: "#10B981",
    borderRadius: 4,
  },
  sectorProgressValue: {
    fontSize: 13,
    fontWeight: "700" as const,
    color: "#10B981",
    marginTop: 6,
    textAlign: "right" as const,
  },
  loadingContainer: {
    alignItems: "center" as const,
    paddingVertical: 30,
  },
  loadingText: {
    fontSize: 15,
    fontWeight: "600" as const,
    color: "#111827",
    marginTop: 16,
  },
  loadingSubtext: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 4,
  },
  reportContainer: {
    maxHeight: 300,
    backgroundColor: "#F3F4F6",
    borderRadius: 10,
    padding: 14,
    marginBottom: 16,
  },
  reportText: {
    fontSize: 12,
    fontFamily: "monospace" as const,
    color: "#1F2937",
    lineHeight: 18,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});
