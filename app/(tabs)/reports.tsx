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
import { useReceipts, PERSONAL } from "@/lib/receipt-context";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";

type ViewMode = "verksamhet" | "person" | "month";

const VERKSAMHET_COLORS: Record<string, string> = {
  "Fredagsboll": "#22C55E",
  "FoodFactory": "#F59E0B",
  "DIY": "#8B5CF6",
  "Dans": "#EC4899",
  "Gym": "#3B82F6",
  "Bulle & Snack": "#F97316",
};

function formatAmount(amount: number) {
  return amount.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

function getMonthLabel(iso: string) {
  const d = new Date(iso);
  const month = d.toLocaleDateString("sv-SE", { month: "short" });
  return month.charAt(0).toUpperCase() + month.slice(1);
}

function getMonthLabelFull(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("sv-SE", { month: "long", year: "numeric" });
}

export default function ReportsScreen() {
  const insets = useSafeAreaInsets();
  const { receipts, verksamheter } = useReceipts();
  const [viewMode, setViewMode] = useState<ViewMode>("verksamhet");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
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

  const filteredReceipts = useMemo(() => {
    if (selectedItems.length === 0) return receipts;
    if (viewMode === "verksamhet") return receipts.filter((r) => selectedItems.includes(r.verksamhet));
    if (viewMode === "person") return receipts.filter((r) => selectedItems.includes(r.person));
    return receipts.filter((r) => selectedItems.includes(getMonthLabel(r.date)));
  }, [receipts, selectedItems, viewMode]);

  const heroAmount = useMemo(
    () => filteredReceipts.reduce((sum, r) => sum + r.amount, 0),
    [filteredReceipts]
  );
  const heroCount = filteredReceipts.length;
  const heroApproved = useMemo(
    () => filteredReceipts.filter((r) => r.status === "approved").length,
    [filteredReceipts]
  );
  const heroPending = useMemo(
    () => filteredReceipts.filter((r) => r.status === "pending").length,
    [filteredReceipts]
  );

  const chartData = useMemo(() => {
    if (viewMode === "verksamhet") {
      return verksamheter.map((v) => ({
        label: v,
        value: receipts
          .filter((r) => r.verksamhet === v)
          .reduce((sum, r) => sum + r.amount, 0),
        color: VERKSAMHET_COLORS[v] || Colors.light.primary,
      })).filter((d) => d.value > 0);
    }
    if (viewMode === "person") {
      const personColors = ["#E53935", "#3B82F6", "#22C55E", "#F59E0B", "#8B5CF6", "#EC4899", "#F97316", "#06B6D4", "#6366F1"];
      return PERSONAL.map((p, i) => ({
        label: p,
        value: receipts
          .filter((r) => r.person === p)
          .reduce((sum, r) => sum + r.amount, 0),
        color: personColors[i % personColors.length],
      })).filter((d) => d.value > 0);
    }
    const monthMap = new Map<string, { full: string; value: number }>();
    receipts.forEach((r) => {
      const full = getMonthLabelFull(r.date);
      const short = getMonthLabel(r.date);
      const existing = monthMap.get(full);
      monthMap.set(full, { full: short, value: (existing?.value || 0) + r.amount });
    });
    return Array.from(monthMap.entries())
      .map(([key, { full, value }]) => ({ label: full, value, color: Colors.light.primary }))
      .reverse();
  }, [receipts, viewMode, verksamheter]);

  const maxValue = useMemo(() => Math.max(...chartData.map((d) => d.value), 1), [chartData]);

  const handleExport = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    let text = "Fryshuset Kvittorapport\n";
    text += "========================\n\n";
    text += `Totalt belopp: ${formatAmount(totalAmount)} kr\n`;
    text += `Antal kvitton: ${totalCount}\n`;
    text += `Godkända: ${approvedCount}\n`;
    text += `Väntande: ${pendingCount}\n\n`;
    text += "--- Per verksamhet ---\n";
    verksamheter.forEach((v) => {
      const sum = receipts
        .filter((r) => r.verksamhet === v)
        .reduce((s, r) => s + r.amount, 0);
      if (sum > 0) text += `${v}: ${formatAmount(sum)} kr\n`;
    });
    text += "\n--- Detaljerade kvitton ---\n";
    receipts.forEach((r) => {
      text += `\n${r.store || "Inköp"} | ${formatAmount(r.amount)} kr | ${r.verksamhet} | ${r.person} | ${new Date(r.date).toLocaleDateString("sv-SE")}\n`;
      if (r.comment) text += `  Kommentar: ${r.comment}\n`;
    });

    try {
      await Share.share({ message: text, title: "Kvittorapport" });
    } catch (e) {
      console.error("Share error:", e);
    }
  };

  const modes: { key: ViewMode; label: string }[] = [
    { key: "verksamhet", label: "Verksamhet" },
    { key: "person", label: "Person" },
    { key: "month", label: "Månad" },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingTop: insets.top + webTopInset + 16,
        paddingBottom: 120,
      }}
      showsVerticalScrollIndicator={false}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text style={styles.title}>Rapporter</Text>

      <Pressable
        style={styles.heroCard}
        onPress={() => {
          setSelectedItems([]);
          Haptics.selectionAsync();
        }}
      >
        <View style={styles.heroTop}>
          <Text style={styles.heroLabel} numberOfLines={1}>
            {selectedItems.length === 0
              ? "Totalt spenderat"
              : selectedItems.length === 1
                ? selectedItems[0]
                : `${selectedItems.length} valda`}
          </Text>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>{heroCount} kvitton</Text>
          </View>
        </View>
        <Text style={styles.heroAmount}>{formatAmount(heroAmount)} kr</Text>
        <View style={styles.heroStats}>
          <View style={styles.heroStat}>
            <View style={[styles.heroDot, { backgroundColor: Colors.light.success }]} />
            <Text style={styles.heroStatText}>{heroApproved} godkända</Text>
          </View>
          <View style={styles.heroStat}>
            <View style={[styles.heroDot, { backgroundColor: "#F59E0B" }]} />
            <Text style={styles.heroStatText}>{heroPending} väntande</Text>
          </View>
          {selectedItems.length > 0 && (
            <View style={styles.heroStat}>
              <Ionicons name="close-circle" size={14} color="rgba(255,255,255,0.7)" />
              <Text style={styles.heroStatText}>Visa alla</Text>
            </View>
          )}
        </View>
      </Pressable>

      <View style={styles.segmentWrap}>
        <View style={styles.segmentRow}>
          {modes.map((m) => (
            <Pressable
              key={m.key}
              style={[
                styles.segment,
                viewMode === m.key && styles.segmentActive,
              ]}
              onPress={() => {
                setViewMode(m.key);
                setSelectedItems([]);
                Haptics.selectionAsync();
              }}
            >
              <Text
                style={[
                  styles.segmentText,
                  viewMode === m.key && styles.segmentTextActive,
                ]}
              >
                {m.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {chartData.length > 0 ? (
        <View style={styles.listWrap}>
          {chartData.map((item, idx) => {
            const pct = maxValue > 0 ? (item.value / maxValue) * 100 : 0;
            const isSelected = selectedItems.includes(item.label);
            return (
              <Pressable
                key={item.label}
                style={[styles.listItem, isSelected && styles.listItemActive]}
                onPress={() => {
                  setSelectedItems((prev) =>
                    isSelected ? prev.filter((s) => s !== item.label) : [...prev, item.label]
                  );
                  Haptics.selectionAsync();
                }}
              >
                <View style={styles.listLeft}>
                  <View style={[styles.listDot, { backgroundColor: item.color }]} />
                  <Text style={[styles.listLabel, isSelected && styles.listLabelActive]} numberOfLines={1}>{item.label}</Text>
                </View>
                <View style={styles.listRight}>
                  <View style={styles.listBarTrack}>
                    <View
                      style={[
                        styles.listBarFill,
                        { width: `${Math.max(pct, 3)}%`, backgroundColor: item.color },
                      ]}
                    />
                  </View>
                  <Text style={[styles.listValue, isSelected && styles.listLabelActive]}>{formatAmount(item.value)} kr</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={styles.emptyWrap}>
          <Ionicons name="analytics-outline" size={40} color="#D1D5DB" />
          <Text style={styles.emptyText}>Inga data att visa</Text>
          <Text style={styles.emptySubtext}>Registrera kvitton för att se statistik</Text>
        </View>
      )}

      <Pressable
        style={({ pressed }) => [
          styles.exportBtn,
          pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
        ]}
        onPress={handleExport}
      >
        <Ionicons name="share-outline" size={18} color={Colors.light.primary} />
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
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    color: Colors.light.text,
    letterSpacing: -0.5,
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  heroCard: {
    marginHorizontal: 24,
    backgroundColor: Colors.light.primary,
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  heroLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: "rgba(255,255,255,0.85)",
  },
  heroBadge: {
    backgroundColor: "rgba(255,255,255,0.12)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  heroBadgeText: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    color: "rgba(255,255,255,0.9)",
  },
  heroAmount: {
    fontFamily: "Inter_700Bold",
    fontSize: 36,
    color: "#FFFFFF",
    letterSpacing: -1,
    marginBottom: 16,
  },
  heroStats: {
    flexDirection: "row",
    gap: 20,
  },
  heroStat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  heroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  heroStatText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: "rgba(255,255,255,0.9)",
  },
  segmentWrap: {
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  segmentRow: {
    flexDirection: "row",
    backgroundColor: "#EBEBEB",
    borderRadius: 12,
    padding: 3,
  },
  segment: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: "center",
  },
  segmentActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  segmentTextActive: {
    color: Colors.light.text,
    fontFamily: "Inter_600SemiBold",
  },
  listWrap: {
    marginHorizontal: 24,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 20,
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F5F5F5",
  },
  listItemActive: {
    backgroundColor: Colors.light.primary + "15",
    borderLeftWidth: 3,
    borderLeftColor: Colors.light.primary,
  },
  listLabelActive: {
    color: Colors.light.primary,
    fontFamily: "Inter_600SemiBold",
  },
  listLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  listDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  listLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: Colors.light.text,
    flex: 1,
  },
  listRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
    justifyContent: "flex-end",
  },
  listBarTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#F5F5F5",
    overflow: "hidden",
    maxWidth: 80,
  },
  listBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  listValue: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: Colors.light.text,
    minWidth: 70,
    textAlign: "right",
  },
  emptyWrap: {
    alignItems: "center",
    paddingVertical: 48,
    marginHorizontal: 24,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    marginBottom: 20,
    gap: 6,
  },
  emptyText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: Colors.light.text,
    marginTop: 8,
  },
  emptySubtext: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  exportBtn: {
    marginHorizontal: 24,
    backgroundColor: Colors.light.primary + "10",
    borderRadius: 14,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.light.primary + "20",
  },
  exportBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.light.primary,
  },
});
