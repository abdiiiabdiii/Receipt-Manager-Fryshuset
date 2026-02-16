import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Platform,
  Share,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState, useMemo } from "react";
import { useReceipts, VERKSAMHETER, PERSONAL } from "@/lib/receipt-context";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";

type ViewMode = "verksamhet" | "person" | "month";

function formatAmount(amount: number) {
  return amount.toFixed(2).replace(".", ",") + " kr";
}

function getMonthLabel(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("sv-SE", { month: "long", year: "numeric" });
}

function BarChart({ data, maxValue }: { data: { label: string; value: number }[]; maxValue: number }) {
  return (
    <View style={styles.chart}>
      {data.map((item) => (
        <View key={item.label} style={styles.barRow}>
          <Text style={styles.barLabel} numberOfLines={1}>
            {item.label}
          </Text>
          <View style={styles.barTrack}>
            <View
              style={[
                styles.barFill,
                {
                  width: maxValue > 0 ? `${Math.max((item.value / maxValue) * 100, 2)}%` : "2%",
                },
              ]}
            />
          </View>
          <Text style={styles.barValue}>{formatAmount(item.value)}</Text>
        </View>
      ))}
    </View>
  );
}

export default function ReportsScreen() {
  const insets = useSafeAreaInsets();
  const { receipts } = useReceipts();
  const [viewMode, setViewMode] = useState<ViewMode>("verksamhet");
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const totalAmount = useMemo(
    () => receipts.reduce((sum, r) => sum + r.amount, 0),
    [receipts]
  );

  const totalCount = receipts.length;
  const approvedCount = useMemo(
    () => receipts.filter((r) => r.status === "approved").length,
    [receipts]
  );
  const pendingCount = useMemo(
    () => receipts.filter((r) => r.status === "pending").length,
    [receipts]
  );

  const chartData = useMemo(() => {
    if (viewMode === "verksamhet") {
      return VERKSAMHETER.map((v) => ({
        label: v,
        value: receipts
          .filter((r) => r.verksamhet === v)
          .reduce((sum, r) => sum + r.amount, 0),
      })).filter((d) => d.value > 0);
    }
    if (viewMode === "person") {
      return PERSONAL.map((p) => ({
        label: p,
        value: receipts
          .filter((r) => r.person === p)
          .reduce((sum, r) => sum + r.amount, 0),
      })).filter((d) => d.value > 0);
    }
    const monthMap = new Map<string, number>();
    receipts.forEach((r) => {
      const label = getMonthLabel(r.date);
      monthMap.set(label, (monthMap.get(label) || 0) + r.amount);
    });
    return Array.from(monthMap.entries())
      .map(([label, value]) => ({ label, value }))
      .reverse();
  }, [receipts, viewMode]);

  const maxValue = useMemo(() => Math.max(...chartData.map((d) => d.value), 1), [chartData]);

  const handleExport = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    let text = "Fryshuset Kvittorapport\n";
    text += "========================\n\n";
    text += `Totalt belopp: ${formatAmount(totalAmount)}\n`;
    text += `Antal kvitton: ${totalCount}\n`;
    text += `Godkända: ${approvedCount}\n`;
    text += `Väntande: ${pendingCount}\n\n`;
    text += "--- Per verksamhet ---\n";
    VERKSAMHETER.forEach((v) => {
      const sum = receipts
        .filter((r) => r.verksamhet === v)
        .reduce((s, r) => s + r.amount, 0);
      if (sum > 0) text += `${v}: ${formatAmount(sum)}\n`;
    });
    text += "\n--- Detaljerade kvitton ---\n";
    receipts.forEach((r) => {
      text += `\n${r.store || "Inköp"} | ${formatAmount(r.amount)} | ${r.verksamhet} | ${r.person} | ${new Date(r.date).toLocaleDateString("sv-SE")}\n`;
      if (r.comment) text += `  Kommentar: ${r.comment}\n`;
    });

    try {
      await Share.share({ message: text, title: "Kvittorapport" });
    } catch (e) {
      console.error("Share error:", e);
    }
  };

  const modes: { key: ViewMode; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { key: "verksamhet", label: "Verksamhet", icon: "business-outline" },
    { key: "person", label: "Person", icon: "people-outline" },
    { key: "month", label: "Månad", icon: "calendar-outline" },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingTop: insets.top + webTopInset + 12,
        paddingBottom: 120,
      }}
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
    >
      <View style={styles.header}>
        <Text style={styles.title}>Rapporter</Text>
      </View>

      <View style={styles.summaryGrid}>
        <View style={[styles.summaryCard, { backgroundColor: "#FEF2F2" }]}>
          <Text style={[styles.summaryValue, { color: Colors.light.primary }]}>
            {formatAmount(totalAmount)}
          </Text>
          <Text style={styles.summaryLabel}>Totalt belopp</Text>
        </View>
        <View style={styles.summaryRow}>
          <View style={[styles.summarySmall, { backgroundColor: "#F0FDF4" }]}>
            <Text style={[styles.summarySmallValue, { color: "#16A34A" }]}>
              {approvedCount}
            </Text>
            <Text style={styles.summarySmallLabel}>Godkända</Text>
          </View>
          <View style={[styles.summarySmall, { backgroundColor: "#FFFBEB" }]}>
            <Text style={[styles.summarySmallValue, { color: "#D97706" }]}>
              {pendingCount}
            </Text>
            <Text style={styles.summarySmallLabel}>Väntande</Text>
          </View>
          <View style={[styles.summarySmall, { backgroundColor: "#F5F5F5" }]}>
            <Text style={[styles.summarySmallValue, { color: "#6B7280" }]}>
              {totalCount}
            </Text>
            <Text style={styles.summarySmallLabel}>Totalt</Text>
          </View>
        </View>
      </View>

      <View style={styles.modeRow}>
        {modes.map((m) => (
          <Pressable
            key={m.key}
            style={[
              styles.modeChip,
              viewMode === m.key && styles.modeChipActive,
            ]}
            onPress={() => {
              setViewMode(m.key);
              Haptics.selectionAsync();
            }}
          >
            <Ionicons
              name={m.icon}
              size={14}
              color={viewMode === m.key ? "#FFF" : Colors.light.textSecondary}
            />
            <Text
              style={[
                styles.modeChipText,
                viewMode === m.key && styles.modeChipTextActive,
              ]}
            >
              {m.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>
          Summering per {viewMode === "verksamhet" ? "verksamhet" : viewMode === "person" ? "person" : "månad"}
        </Text>
        {chartData.length > 0 ? (
          <BarChart data={chartData} maxValue={maxValue} />
        ) : (
          <View style={styles.chartEmpty}>
            <Ionicons name="bar-chart-outline" size={32} color="#D1D5DB" />
            <Text style={styles.chartEmptyText}>
              Inga data att visa ännu
            </Text>
          </View>
        )}
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.exportBtn,
          pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
        ]}
        onPress={handleExport}
      >
        <Ionicons name="share-outline" size={20} color="#FFF" />
        <Text style={styles.exportBtnText}>Exportera rapport</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    color: Colors.light.text,
    letterSpacing: -0.5,
  },
  summaryGrid: {
    paddingHorizontal: 24,
    gap: 10,
    marginBottom: 20,
  },
  summaryCard: {
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
  },
  summaryValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 24,
    letterSpacing: -0.5,
  },
  summaryLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 4,
  },
  summaryRow: {
    flexDirection: "row",
    gap: 10,
  },
  summarySmall: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
  },
  summarySmallValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 20,
  },
  summarySmallLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  modeRow: {
    flexDirection: "row",
    paddingHorizontal: 24,
    gap: 8,
    marginBottom: 16,
  },
  modeChip: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  modeChipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  modeChipText: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  modeChipTextActive: {
    color: "#FFF",
  },
  chartCard: {
    marginHorizontal: 24,
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "#F0F0F0",
    marginBottom: 20,
  },
  chartTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.light.text,
    marginBottom: 16,
  },
  chart: {
    gap: 12,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  barLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: Colors.light.textSecondary,
    width: 90,
  },
  barTrack: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#F3F4F6",
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 4,
    backgroundColor: Colors.light.primary,
  },
  barValue: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    color: Colors.light.text,
    width: 80,
    textAlign: "right",
  },
  chartEmpty: {
    alignItems: "center",
    paddingVertical: 30,
    gap: 8,
  },
  chartEmptyText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  exportBtn: {
    marginHorizontal: 24,
    backgroundColor: Colors.light.primary,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  exportBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: "#FFF",
  },
});
