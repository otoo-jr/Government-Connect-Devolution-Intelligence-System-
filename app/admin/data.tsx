import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
} from "react-native";
import { useLanguage } from "@/contexts/language-context";
import { useCounty } from "@/contexts/county-context";
import {
  Upload,
  FileText,
  Plus,
  X,
  ChevronDown,
  Activity,
  Droplets,
  Zap,
  Trash2,
  GraduationCap,
  Shield,
  Leaf,
  Truck,
  Heart,
  CheckCircle,
  AlertTriangle,
  Clock,
  TrendingUp,
  TrendingDown,
  Minus,
  Filter,
} from "lucide-react-native";

type SectorType =
  | "health"
  | "roads"
  | "water"
  | "electricity"
  | "garbage"
  | "education"
  | "security"
  | "agriculture"
  | "environment";

type ReportType = "performance" | "incident" | "budget" | "progress" | "audit";

interface SectorData {
  id: string;
  sector: SectorType;
  countyId: string;
  title: string;
  description: string;
  metrics: {
    key: string;
    value: number;
    unit: string;
    trend?: "up" | "down" | "stable";
  }[];
  issues: {
    description: string;
    severity: "low" | "medium" | "high" | "critical";
    status: "open" | "in_progress" | "resolved";
  }[];
  uploadedBy: string;
  createdAt: Date;
}

interface SectorReport {
  id: string;
  title: string;
  sector: SectorType;
  reportType: ReportType;
  countyId: string;
  period: { start: Date; end: Date };
  summary: string;
  findings: string[];
  recommendations: string[];
  status: "draft" | "submitted" | "approved" | "rejected";
  uploadedBy: string;
  createdAt: Date;
}

const SECTORS: { key: SectorType; label: string; icon: any; color: string }[] = [
  { key: "health", label: "Health", icon: Heart, color: "#EF4444" },
  { key: "roads", label: "Roads & Infrastructure", icon: Truck, color: "#F59E0B" },
  { key: "water", label: "Water & Sanitation", icon: Droplets, color: "#3B82F6" },
  { key: "electricity", label: "Electricity", icon: Zap, color: "#8B5CF6" },
  { key: "garbage", label: "Garbage & Waste", icon: Trash2, color: "#10B981" },
  { key: "education", label: "Education", icon: GraduationCap, color: "#EC4899" },
  { key: "security", label: "Security", icon: Shield, color: "#6366F1" },
  { key: "agriculture", label: "Agriculture", icon: Leaf, color: "#22C55E" },
  { key: "environment", label: "Environment", icon: Activity, color: "#14B8A6" },
];

const REPORT_TYPES: { key: ReportType; label: string }[] = [
  { key: "performance", label: "Performance Report" },
  { key: "incident", label: "Incident Report" },
  { key: "budget", label: "Budget Report" },
  { key: "progress", label: "Progress Report" },
  { key: "audit", label: "Audit Report" },
];

const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

export default function AdminDataScreen() {
  useLanguage();
  const { selectedCounty } = useCounty();
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<"data" | "reports">("data");
  const [selectedSector, setSelectedSector] = useState<SectorType | "all">("all");
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showSectorPicker, setShowSectorPicker] = useState(false);

  const [sectorDataList, setSectorDataList] = useState<SectorData[]>([
    {
      id: "sd-1",
      sector: "health",
      countyId: "CNT-047",
      title: "Q4 Health Facilities Status",
      description: "Quarterly assessment of public health facilities",
      metrics: [
        { key: "Facilities Operational", value: 45, unit: "facilities", trend: "up" },
        { key: "Bed Occupancy Rate", value: 78, unit: "%", trend: "stable" },
        { key: "Staff Shortage", value: 12, unit: "%", trend: "down" },
      ],
      issues: [
        { description: "Medical supplies shortage in rural dispensaries", severity: "high", status: "in_progress" },
        { description: "Equipment maintenance backlog", severity: "medium", status: "open" },
      ],
      uploadedBy: "Admin User",
      createdAt: new Date("2025-01-15"),
    },
    {
      id: "sd-2",
      sector: "roads",
      countyId: "CNT-047",
      title: "Road Network Assessment",
      description: "Current state of county road infrastructure",
      metrics: [
        { key: "Paved Roads", value: 340, unit: "km", trend: "up" },
        { key: "Roads Needing Repair", value: 85, unit: "km", trend: "down" },
        { key: "Bridges Functional", value: 28, unit: "bridges", trend: "stable" },
      ],
      issues: [
        { description: "Major potholes on Mombasa Road section", severity: "critical", status: "open" },
        { description: "Drainage system blocked in CBD", severity: "high", status: "in_progress" },
      ],
      uploadedBy: "Admin User",
      createdAt: new Date("2025-01-20"),
    },
    {
      id: "sd-3",
      sector: "water",
      countyId: "CNT-047",
      title: "Water Distribution Report",
      description: "Analysis of water supply across wards",
      metrics: [
        { key: "Coverage Rate", value: 72, unit: "%", trend: "up" },
        { key: "Daily Supply", value: 450000, unit: "m³", trend: "stable" },
        { key: "Leakage Rate", value: 18, unit: "%", trend: "down" },
      ],
      issues: [
        { description: "Pipeline burst in Eastlands", severity: "high", status: "resolved" },
        { description: "Low pressure in Westlands", severity: "medium", status: "open" },
      ],
      uploadedBy: "Admin User",
      createdAt: new Date("2025-01-25"),
    },
  ]);

  const [reportsList, setReportsList] = useState<SectorReport[]>([
    {
      id: "rpt-1",
      title: "Annual Health Sector Performance",
      sector: "health",
      reportType: "performance",
      countyId: "CNT-047",
      period: { start: new Date("2025-01-01"), end: new Date("2025-12-31") },
      summary: "Comprehensive review of health sector achievements and challenges",
      findings: [
        "Maternal mortality reduced by 15%",
        "Vaccination coverage improved to 89%",
        "Emergency response time decreased",
      ],
      recommendations: [
        "Increase budget allocation for rural facilities",
        "Deploy more healthcare workers",
        "Upgrade diagnostic equipment",
      ],
      status: "approved",
      uploadedBy: "Admin User",
      createdAt: new Date("2025-01-10"),
    },
    {
      id: "rpt-2",
      title: "Road Infrastructure Audit Q4",
      sector: "roads",
      reportType: "audit",
      countyId: "CNT-047",
      period: { start: new Date("2025-10-01"), end: new Date("2025-12-31") },
      summary: "Audit of road construction and maintenance projects",
      findings: [
        "Budget utilization at 87%",
        "Quality standards met in 92% of projects",
        "Some contractor delays noted",
      ],
      recommendations: [
        "Enforce stricter contract timelines",
        "Implement quality checkpoints",
        "Review procurement processes",
      ],
      status: "submitted",
      uploadedBy: "Admin User",
      createdAt: new Date("2025-01-18"),
    },
  ]);

  const [newData, setNewData] = useState({
    sector: "health" as SectorType,
    title: "",
    description: "",
    metricKey: "",
    metricValue: "",
    metricUnit: "",
    issueDesc: "",
    issueSeverity: "medium" as "low" | "medium" | "high" | "critical",
  });

  const [newReport, setNewReport] = useState({
    sector: "health" as SectorType,
    reportType: "performance" as ReportType,
    title: "",
    summary: "",
    finding: "",
    recommendation: "",
  });

  const [tempMetrics, setTempMetrics] = useState<{ key: string; value: number; unit: string }[]>([]);
  const [tempIssues, setTempIssues] = useState<{ description: string; severity: string; status: string }[]>([]);
  const [tempFindings, setTempFindings] = useState<string[]>([]);
  const [tempRecommendations, setTempRecommendations] = useState<string[]>([]);

  const filteredData = useMemo(() => {
    if (selectedSector === "all") return sectorDataList;
    return sectorDataList.filter((d) => d.sector === selectedSector);
  }, [sectorDataList, selectedSector]);

  const filteredReports = useMemo(() => {
    if (selectedSector === "all") return reportsList;
    return reportsList.filter((r) => r.sector === selectedSector);
  }, [reportsList, selectedSector]);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  };

  const getSectorInfo = (sector: SectorType) => {
    return SECTORS.find((s) => s.key === sector) || SECTORS[0];
  };

  const addMetric = () => {
    if (newData.metricKey && newData.metricValue && newData.metricUnit) {
      setTempMetrics([
        ...tempMetrics,
        { key: newData.metricKey, value: parseFloat(newData.metricValue), unit: newData.metricUnit },
      ]);
      setNewData({ ...newData, metricKey: "", metricValue: "", metricUnit: "" });
    }
  };

  const addIssue = () => {
    if (newData.issueDesc) {
      setTempIssues([
        ...tempIssues,
        { description: newData.issueDesc, severity: newData.issueSeverity, status: "open" },
      ]);
      setNewData({ ...newData, issueDesc: "" });
    }
  };

  const addFinding = () => {
    if (newReport.finding) {
      setTempFindings([...tempFindings, newReport.finding]);
      setNewReport({ ...newReport, finding: "" });
    }
  };

  const addRecommendation = () => {
    if (newReport.recommendation) {
      setTempRecommendations([...tempRecommendations, newReport.recommendation]);
      setNewReport({ ...newReport, recommendation: "" });
    }
  };

  const submitSectorData = () => {
    if (!newData.title || !newData.description) {
      Alert.alert("Error", "Please fill in title and description");
      return;
    }

    const data: SectorData = {
      id: generateId(),
      sector: newData.sector,
      countyId: selectedCounty?.id || "CNT-047",
      title: newData.title,
      description: newData.description,
      metrics: tempMetrics,
      issues: tempIssues as any,
      uploadedBy: "Admin User",
      createdAt: new Date(),
    };

    setSectorDataList([data, ...sectorDataList]);
    setShowUploadModal(false);
    setNewData({
      sector: "health",
      title: "",
      description: "",
      metricKey: "",
      metricValue: "",
      metricUnit: "",
      issueDesc: "",
      issueSeverity: "medium",
    });
    setTempMetrics([]);
    setTempIssues([]);
    Alert.alert("Success", "Sector data uploaded successfully");
  };

  const submitReport = () => {
    if (!newReport.title || !newReport.summary) {
      Alert.alert("Error", "Please fill in title and summary");
      return;
    }

    const report: SectorReport = {
      id: generateId(),
      title: newReport.title,
      sector: newReport.sector,
      reportType: newReport.reportType,
      countyId: selectedCounty?.id || "CNT-047",
      period: { start: new Date(), end: new Date() },
      summary: newReport.summary,
      findings: tempFindings,
      recommendations: tempRecommendations,
      status: "submitted",
      uploadedBy: "Admin User",
      createdAt: new Date(),
    };

    setReportsList([report, ...reportsList]);
    setShowReportModal(false);
    setNewReport({
      sector: "health",
      reportType: "performance",
      title: "",
      summary: "",
      finding: "",
      recommendation: "",
    });
    setTempFindings([]);
    setTempRecommendations([]);
    Alert.alert("Success", "Report submitted successfully");
  };

  const getTrendIcon = (trend?: "up" | "down" | "stable") => {
    if (trend === "up") return <TrendingUp size={14} color="#10B981" />;
    if (trend === "down") return <TrendingDown size={14} color="#EF4444" />;
    return <Minus size={14} color="#6B7280" />;
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "#DC2626";
      case "high":
        return "#EF4444";
      case "medium":
        return "#F59E0B";
      default:
        return "#10B981";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "resolved":
      case "approved":
        return <CheckCircle size={14} color="#10B981" />;
      case "in_progress":
      case "submitted":
        return <Clock size={14} color="#3B82F6" />;
      case "rejected":
        return <X size={14} color="#EF4444" />;
      default:
        return <AlertTriangle size={14} color="#F59E0B" />;
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#3B82F6"]} />}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title}>Data & Reports</Text>
            <Text style={styles.subtitle}>{selectedCounty?.name || "County"} Sector Management</Text>
          </View>

          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[styles.tab, activeTab === "data" && styles.tabActive]}
              onPress={() => setActiveTab("data")}
            >
              <Upload size={18} color={activeTab === "data" ? "#FFFFFF" : "#6B7280"} />
              <Text style={[styles.tabText, activeTab === "data" && styles.tabTextActive]}>Sector Data</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === "reports" && styles.tabActive]}
              onPress={() => setActiveTab("reports")}
            >
              <FileText size={18} color={activeTab === "reports" ? "#FFFFFF" : "#6B7280"} />
              <Text style={[styles.tabText, activeTab === "reports" && styles.tabTextActive]}>Reports</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.filterRow}>
            <TouchableOpacity style={styles.filterButton} onPress={() => setShowSectorPicker(true)}>
              <Filter size={16} color="#3B82F6" />
              <Text style={styles.filterText}>
                {selectedSector === "all" ? "All Sectors" : getSectorInfo(selectedSector as SectorType).label}
              </Text>
              <ChevronDown size={16} color="#6B7280" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => (activeTab === "data" ? setShowUploadModal(true) : setShowReportModal(true))}
            >
              <Plus size={18} color="#FFFFFF" />
              <Text style={styles.addButtonText}>{activeTab === "data" ? "Upload Data" : "New Report"}</Text>
            </TouchableOpacity>
          </View>

          {activeTab === "data" && (
            <View style={styles.section}>
              {filteredData.length === 0 ? (
                <View style={styles.emptyState}>
                  <Upload size={48} color="#D1D5DB" />
                  <Text style={styles.emptyText}>No sector data uploaded</Text>
                  <Text style={styles.emptySubtext}>Upload data from different sectors</Text>
                </View>
              ) : (
                filteredData.map((data) => {
                  const sectorInfo = getSectorInfo(data.sector);
                  const SectorIcon = sectorInfo.icon;
                  return (
                    <View key={data.id} style={styles.dataCard}>
                      <View style={styles.dataHeader}>
                        <View style={[styles.sectorBadge, { backgroundColor: `${sectorInfo.color}20` }]}>
                          <SectorIcon size={16} color={sectorInfo.color} />
                          <Text style={[styles.sectorBadgeText, { color: sectorInfo.color }]}>{sectorInfo.label}</Text>
                        </View>
                        <Text style={styles.dataDate}>{data.createdAt.toLocaleDateString()}</Text>
                      </View>
                      <Text style={styles.dataTitle}>{data.title}</Text>
                      <Text style={styles.dataDesc}>{data.description}</Text>

                      {data.metrics.length > 0 && (
                        <View style={styles.metricsContainer}>
                          <Text style={styles.metricsTitle}>Key Metrics</Text>
                          <View style={styles.metricsGrid}>
                            {data.metrics.map((metric, idx) => (
                              <View key={idx} style={styles.metricItem}>
                                <Text style={styles.metricValue}>
                                  {metric.value.toLocaleString()} {metric.unit}
                                </Text>
                                <View style={styles.metricLabel}>
                                  <Text style={styles.metricKey}>{metric.key}</Text>
                                  {getTrendIcon(metric.trend)}
                                </View>
                              </View>
                            ))}
                          </View>
                        </View>
                      )}

                      {data.issues.length > 0 && (
                        <View style={styles.issuesContainer}>
                          <Text style={styles.issuesTitle}>Issues ({data.issues.length})</Text>
                          {data.issues.map((issue, idx) => (
                            <View key={idx} style={styles.issueItem}>
                              <View style={[styles.severityDot, { backgroundColor: getSeverityColor(issue.severity) }]} />
                              <Text style={styles.issueText} numberOfLines={2}>
                                {issue.description}
                              </Text>
                              {getStatusIcon(issue.status)}
                            </View>
                          ))}
                        </View>
                      )}
                    </View>
                  );
                })
              )}
            </View>
          )}

          {activeTab === "reports" && (
            <View style={styles.section}>
              {filteredReports.length === 0 ? (
                <View style={styles.emptyState}>
                  <FileText size={48} color="#D1D5DB" />
                  <Text style={styles.emptyText}>No reports available</Text>
                  <Text style={styles.emptySubtext}>Create sector reports</Text>
                </View>
              ) : (
                filteredReports.map((report) => {
                  const sectorInfo = getSectorInfo(report.sector);
                  const SectorIcon = sectorInfo.icon;
                  return (
                    <View key={report.id} style={styles.reportCard}>
                      <View style={styles.reportHeader}>
                        <View style={[styles.sectorBadge, { backgroundColor: `${sectorInfo.color}20` }]}>
                          <SectorIcon size={14} color={sectorInfo.color} />
                          <Text style={[styles.sectorBadgeText, { color: sectorInfo.color }]}>{sectorInfo.label}</Text>
                        </View>
                        <View style={styles.statusContainer}>
                          {getStatusIcon(report.status)}
                          <Text style={styles.statusText}>{report.status}</Text>
                        </View>
                      </View>
                      <Text style={styles.reportTitle}>{report.title}</Text>
                      <View style={styles.reportTypeBadge}>
                        <Text style={styles.reportTypeText}>
                          {REPORT_TYPES.find((rt) => rt.key === report.reportType)?.label || report.reportType}
                        </Text>
                      </View>
                      <Text style={styles.reportSummary}>{report.summary}</Text>

                      {report.findings.length > 0 && (
                        <View style={styles.findingsContainer}>
                          <Text style={styles.findingsTitle}>Key Findings</Text>
                          {report.findings.slice(0, 3).map((finding, idx) => (
                            <View key={idx} style={styles.findingItem}>
                              <View style={styles.bulletPoint} />
                              <Text style={styles.findingText}>{finding}</Text>
                            </View>
                          ))}
                        </View>
                      )}

                      {report.recommendations.length > 0 && (
                        <View style={styles.recommendationsContainer}>
                          <Text style={styles.recommendationsTitle}>Recommendations</Text>
                          {report.recommendations.slice(0, 2).map((rec, idx) => (
                            <View key={idx} style={styles.recommendationItem}>
                              <CheckCircle size={12} color="#10B981" />
                              <Text style={styles.recommendationText}>{rec}</Text>
                            </View>
                          ))}
                        </View>
                      )}

                      <Text style={styles.reportDate}>Submitted: {report.createdAt.toLocaleDateString()}</Text>
                    </View>
                  );
                })
              )}
            </View>
          )}
        </View>
      </ScrollView>

      <Modal visible={showSectorPicker} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} onPress={() => setShowSectorPicker(false)} activeOpacity={1}>
          <View style={styles.pickerModal}>
            <Text style={styles.pickerTitle}>Select Sector</Text>
            <TouchableOpacity
              style={[styles.pickerItem, selectedSector === "all" && styles.pickerItemActive]}
              onPress={() => {
                setSelectedSector("all");
                setShowSectorPicker(false);
              }}
            >
              <Filter size={20} color={selectedSector === "all" ? "#3B82F6" : "#6B7280"} />
              <Text style={[styles.pickerItemText, selectedSector === "all" && styles.pickerItemTextActive]}>
                All Sectors
              </Text>
            </TouchableOpacity>
            {SECTORS.map((sector) => {
              const Icon = sector.icon;
              return (
                <TouchableOpacity
                  key={sector.key}
                  style={[styles.pickerItem, selectedSector === sector.key && styles.pickerItemActive]}
                  onPress={() => {
                    setSelectedSector(sector.key);
                    setShowSectorPicker(false);
                  }}
                >
                  <Icon size={20} color={selectedSector === sector.key ? sector.color : "#6B7280"} />
                  <Text style={[styles.pickerItemText, selectedSector === sector.key && styles.pickerItemTextActive]}>
                    {sector.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showUploadModal} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Upload Sector Data</Text>
              <TouchableOpacity onPress={() => setShowUploadModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              <Text style={styles.inputLabel}>Sector</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sectorScroll}>
                {SECTORS.map((sector) => {
                  const Icon = sector.icon;
                  return (
                    <TouchableOpacity
                      key={sector.key}
                      style={[styles.sectorChip, newData.sector === sector.key && styles.sectorChipActive]}
                      onPress={() => setNewData({ ...newData, sector: sector.key })}
                    >
                      <Icon size={16} color={newData.sector === sector.key ? "#FFFFFF" : sector.color} />
                      <Text style={[styles.sectorChipText, newData.sector === sector.key && styles.sectorChipTextActive]}>
                        {sector.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.inputLabel}>Title</Text>
              <TextInput
                style={styles.input}
                value={newData.title}
                onChangeText={(t) => setNewData({ ...newData, title: t })}
                placeholder="e.g., Q1 Health Report"
              />

              <Text style={styles.inputLabel}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={newData.description}
                onChangeText={(t) => setNewData({ ...newData, description: t })}
                placeholder="Brief description of the data"
                multiline
                numberOfLines={3}
              />

              <Text style={styles.inputLabel}>Add Metrics</Text>
              <View style={styles.metricInputRow}>
                <TextInput
                  style={[styles.input, styles.metricInput]}
                  value={newData.metricKey}
                  onChangeText={(t) => setNewData({ ...newData, metricKey: t })}
                  placeholder="Metric name"
                />
                <TextInput
                  style={[styles.input, styles.metricInputSmall]}
                  value={newData.metricValue}
                  onChangeText={(t) => setNewData({ ...newData, metricValue: t })}
                  placeholder="Value"
                  keyboardType="numeric"
                />
                <TextInput
                  style={[styles.input, styles.metricInputSmall]}
                  value={newData.metricUnit}
                  onChangeText={(t) => setNewData({ ...newData, metricUnit: t })}
                  placeholder="Unit"
                />
                <TouchableOpacity style={styles.addMetricBtn} onPress={addMetric}>
                  <Plus size={18} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              {tempMetrics.length > 0 && (
                <View style={styles.tempList}>
                  {tempMetrics.map((m, i) => (
                    <View key={i} style={styles.tempItem}>
                      <Text style={styles.tempItemText}>
                        {m.key}: {m.value} {m.unit}
                      </Text>
                      <TouchableOpacity onPress={() => setTempMetrics(tempMetrics.filter((_, idx) => idx !== i))}>
                        <X size={16} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              <Text style={styles.inputLabel}>Add Issues</Text>
              <View style={styles.issueInputRow}>
                <TextInput
                  style={[styles.input, styles.issueInput]}
                  value={newData.issueDesc}
                  onChangeText={(t) => setNewData({ ...newData, issueDesc: t })}
                  placeholder="Describe issue"
                />
                <TouchableOpacity style={styles.addMetricBtn} onPress={addIssue}>
                  <Plus size={18} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              {tempIssues.length > 0 && (
                <View style={styles.tempList}>
                  {tempIssues.map((issue, i) => (
                    <View key={i} style={styles.tempItem}>
                      <Text style={styles.tempItemText}>{issue.description}</Text>
                      <TouchableOpacity onPress={() => setTempIssues(tempIssues.filter((_, idx) => idx !== i))}>
                        <X size={16} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              <TouchableOpacity style={styles.submitButton} onPress={submitSectorData}>
                <Upload size={18} color="#FFFFFF" />
                <Text style={styles.submitButtonText}>Upload Sector Data</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={showReportModal} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Report</Text>
              <TouchableOpacity onPress={() => setShowReportModal(false)}>
                <X size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              <Text style={styles.inputLabel}>Sector</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sectorScroll}>
                {SECTORS.map((sector) => {
                  const Icon = sector.icon;
                  return (
                    <TouchableOpacity
                      key={sector.key}
                      style={[styles.sectorChip, newReport.sector === sector.key && styles.sectorChipActive]}
                      onPress={() => setNewReport({ ...newReport, sector: sector.key })}
                    >
                      <Icon size={16} color={newReport.sector === sector.key ? "#FFFFFF" : sector.color} />
                      <Text
                        style={[styles.sectorChipText, newReport.sector === sector.key && styles.sectorChipTextActive]}
                      >
                        {sector.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.inputLabel}>Report Type</Text>
              <View style={styles.reportTypeRow}>
                {REPORT_TYPES.map((rt) => (
                  <TouchableOpacity
                    key={rt.key}
                    style={[styles.reportTypeChip, newReport.reportType === rt.key && styles.reportTypeChipActive]}
                    onPress={() => setNewReport({ ...newReport, reportType: rt.key })}
                  >
                    <Text
                      style={[
                        styles.reportTypeChipText,
                        newReport.reportType === rt.key && styles.reportTypeChipTextActive,
                      ]}
                    >
                      {rt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Title</Text>
              <TextInput
                style={styles.input}
                value={newReport.title}
                onChangeText={(t) => setNewReport({ ...newReport, title: t })}
                placeholder="Report title"
              />

              <Text style={styles.inputLabel}>Summary</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={newReport.summary}
                onChangeText={(t) => setNewReport({ ...newReport, summary: t })}
                placeholder="Executive summary"
                multiline
                numberOfLines={3}
              />

              <Text style={styles.inputLabel}>Add Findings</Text>
              <View style={styles.issueInputRow}>
                <TextInput
                  style={[styles.input, styles.issueInput]}
                  value={newReport.finding}
                  onChangeText={(t) => setNewReport({ ...newReport, finding: t })}
                  placeholder="Key finding"
                />
                <TouchableOpacity style={styles.addMetricBtn} onPress={addFinding}>
                  <Plus size={18} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              {tempFindings.length > 0 && (
                <View style={styles.tempList}>
                  {tempFindings.map((f, i) => (
                    <View key={i} style={styles.tempItem}>
                      <Text style={styles.tempItemText}>{f}</Text>
                      <TouchableOpacity onPress={() => setTempFindings(tempFindings.filter((_, idx) => idx !== i))}>
                        <X size={16} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              <Text style={styles.inputLabel}>Add Recommendations</Text>
              <View style={styles.issueInputRow}>
                <TextInput
                  style={[styles.input, styles.issueInput]}
                  value={newReport.recommendation}
                  onChangeText={(t) => setNewReport({ ...newReport, recommendation: t })}
                  placeholder="Recommendation"
                />
                <TouchableOpacity style={styles.addMetricBtn} onPress={addRecommendation}>
                  <Plus size={18} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              {tempRecommendations.length > 0 && (
                <View style={styles.tempList}>
                  {tempRecommendations.map((r, i) => (
                    <View key={i} style={styles.tempItem}>
                      <Text style={styles.tempItemText}>{r}</Text>
                      <TouchableOpacity
                        onPress={() => setTempRecommendations(tempRecommendations.filter((_, idx) => idx !== i))}
                      >
                        <X size={16} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              <TouchableOpacity style={styles.submitButton} onPress={submitReport}>
                <FileText size={18} color="#FFFFFF" />
                <Text style={styles.submitButtonText}>Submit Report</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
  },
  header: {
    marginBottom: 20,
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
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#E5E7EB",
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  tabActive: {
    backgroundColor: "#3B82F6",
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#6B7280",
  },
  tabTextActive: {
    color: "#FFFFFF",
  },
  filterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  filterButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    gap: 8,
  },
  filterText: {
    fontSize: 14,
    color: "#374151",
    fontWeight: "500" as const,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#3B82F6",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
  },
  addButtonText: {
    fontSize: 14,
    color: "#FFFFFF",
    fontWeight: "600" as const,
  },
  section: {
    marginBottom: 20,
  },
  dataCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  dataHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectorBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  sectorBadgeText: {
    fontSize: 12,
    fontWeight: "600" as const,
  },
  dataDate: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  dataTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: "#111827",
    marginBottom: 6,
  },
  dataDesc: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 16,
    lineHeight: 20,
  },
  metricsContainer: {
    marginBottom: 16,
  },
  metricsTitle: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: "#374151",
    marginBottom: 10,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  metricItem: {
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
    padding: 12,
    minWidth: "30%",
    flex: 1,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#111827",
    marginBottom: 4,
  },
  metricLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metricKey: {
    fontSize: 11,
    color: "#6B7280",
    flex: 1,
  },
  issuesContainer: {
    backgroundColor: "#FEF3C7",
    borderRadius: 10,
    padding: 12,
  },
  issuesTitle: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: "#92400E",
    marginBottom: 10,
  },
  issueItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  severityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  issueText: {
    fontSize: 13,
    color: "#78350F",
    flex: 1,
  },
  reportCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  reportHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500" as const,
    textTransform: "capitalize" as const,
  },
  reportTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: "#111827",
    marginBottom: 8,
  },
  reportTypeBadge: {
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: "flex-start",
    marginBottom: 10,
  },
  reportTypeText: {
    fontSize: 12,
    color: "#3B82F6",
    fontWeight: "500" as const,
  },
  reportSummary: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 16,
    lineHeight: 20,
  },
  findingsContainer: {
    marginBottom: 12,
  },
  findingsTitle: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: "#374151",
    marginBottom: 8,
  },
  findingItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginBottom: 6,
  },
  bulletPoint: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#3B82F6",
    marginTop: 6,
  },
  findingText: {
    fontSize: 13,
    color: "#374151",
    flex: 1,
    lineHeight: 18,
  },
  recommendationsContainer: {
    backgroundColor: "#D1FAE5",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  recommendationsTitle: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: "#065F46",
    marginBottom: 8,
  },
  recommendationItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginBottom: 6,
  },
  recommendationText: {
    fontSize: 13,
    color: "#047857",
    flex: 1,
    lineHeight: 18,
  },
  reportDate: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 4,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: "#374151",
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  pickerModal: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    width: "100%",
    maxWidth: 350,
    maxHeight: "80%",
  },
  pickerTitle: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: "#111827",
    marginBottom: 16,
    textAlign: "center",
  },
  pickerItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 10,
    gap: 12,
    marginBottom: 4,
  },
  pickerItemActive: {
    backgroundColor: "#EFF6FF",
  },
  pickerItemText: {
    fontSize: 15,
    color: "#374151",
  },
  pickerItemTextActive: {
    color: "#3B82F6",
    fontWeight: "600" as const,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: "#111827",
  },
  modalScroll: {
    padding: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#374151",
    marginBottom: 8,
    marginTop: 12,
  },
  input: {
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: "#111827",
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  sectorScroll: {
    marginBottom: 8,
  },
  sectorChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    marginRight: 8,
    gap: 6,
  },
  sectorChipActive: {
    backgroundColor: "#3B82F6",
  },
  sectorChipText: {
    fontSize: 13,
    color: "#374151",
    fontWeight: "500" as const,
  },
  sectorChipTextActive: {
    color: "#FFFFFF",
  },
  reportTypeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  reportTypeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
  },
  reportTypeChipActive: {
    backgroundColor: "#3B82F6",
  },
  reportTypeChipText: {
    fontSize: 12,
    color: "#374151",
    fontWeight: "500" as const,
  },
  reportTypeChipTextActive: {
    color: "#FFFFFF",
  },
  metricInputRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  metricInput: {
    flex: 2,
  },
  metricInputSmall: {
    flex: 1,
  },
  addMetricBtn: {
    backgroundColor: "#3B82F6",
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  issueInputRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  issueInput: {
    flex: 1,
  },
  tempList: {
    marginTop: 10,
    gap: 6,
  },
  tempItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
  },
  tempItemText: {
    fontSize: 13,
    color: "#1E40AF",
    flex: 1,
  },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#3B82F6",
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 24,
    marginBottom: 40,
    gap: 8,
  },
  submitButtonText: {
    fontSize: 16,
    color: "#FFFFFF",
    fontWeight: "700" as const,
  },
});
