import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useReceipts, Receipt } from "@/lib/receipt-context";
import Colors from "@/constants/colors";

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("sv-SE", { day: "numeric", month: "short" });
}

function formatAmount(amount: number) {
  return amount.toFixed(2).replace(".", ",") + " kr";
}

function StatusBadge({ status }: { status: Receipt["status"] }) {
  const config = {
    pending: { bg: "#FEF3C7", text: "#D97706", label: "Väntar" },
    approved: { bg: "#DCFCE7", text: "#16A34A", label: "Godkänd" },
    archived: { bg: "#E5E7EB", text: "#6B7280", label: "Arkiverad" },
  };
  const c = config[status];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={[styles.badgeText, { color: c.text }]}>{c.label}</Text>
    </View>
  );
}

function ReceiptRow({ receipt }: { receipt: Receipt }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.receiptRow, pressed && { opacity: 0.7 }]}
      onPress={() =>
        router.push({
          pathname: "/receipt-detail",
          params: { id: receipt.id },
        })
      }
    >
      <View style={styles.receiptIcon}>
        <Ionicons name="cart-outline" size={18} color="#6B7280" />
      </View>
      <View style={styles.receiptInfo}>
        <View style={styles.receiptTop}>
          <Text style={styles.receiptStore} numberOfLines={1}>
            {receipt.store || "Inköp"}
          </Text>
          <Text style={styles.receiptAmount}>{formatAmount(receipt.amount)}</Text>
        </View>
        <View style={styles.receiptBottom}>
          <Text style={styles.receiptMeta}>{receipt.verksamhet}</Text>
          <StatusBadge status={receipt.status} />
        </View>
      </View>
    </Pressable>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { receipts, pendingCount } = useReceipts();
  const recentReceipts = receipts.slice(0, 5);
  const webTopInset = Platform.OS === "web" ? 67 : 0;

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
      <View style={styles.header}>
        <View>
          <View style={styles.headerBrand}>
            <View style={styles.brandIcon}>
              <Ionicons name="flash" size={14} color="#FFF" />
            </View>
            <Text style={styles.headerTitle}>Fryshuset Staff</Text>
          </View>
          <Text style={styles.headerSubtitle}>Välkommen tillbaka</Text>
        </View>
        <View style={styles.avatarWrap}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={20} color="#9CA3AF" />
          </View>
          {pendingCount > 0 && <View style={styles.avatarDot} />}
        </View>
      </View>

      {pendingCount > 0 && (
        <Pressable
          style={({ pressed }) => [
            styles.alertCard,
            pressed && { opacity: 0.85 },
          ]}
          onPress={() => router.push("/(tabs)/receipts")}
        >
          <View style={styles.alertIconWrap}>
            <Ionicons name="receipt-outline" size={22} color={Colors.light.primary} />
          </View>
          <View style={styles.alertContent}>
            <Text style={styles.alertTitle}>
              {pendingCount} väntande kvitto{pendingCount > 1 ? "n" : ""}
            </Text>
            <Text style={styles.alertDesc}>
              Du har oregistrerade inköp som behöver hanteras.
            </Text>
            <View style={styles.alertAction}>
              <Text style={styles.alertActionText}>Hantera nu</Text>
              <Ionicons
                name="arrow-forward"
                size={12}
                color={Colors.light.primary}
              />
            </View>
          </View>
        </Pressable>
      )}

      <Text style={styles.sectionLabel}>Snabbval</Text>
      <View style={styles.quickGrid}>
        <Pressable
          style={({ pressed }) => [
            styles.quickPrimary,
            pressed && { opacity: 0.9, transform: [{ scale: 0.97 }] },
          ]}
          onPress={() => router.push("/add-receipt")}
        >
          <View style={styles.quickIconCircle}>
            <Ionicons name="camera" size={22} color="#FFF" />
          </View>
          <View>
            <Text style={styles.quickPrimaryTitle}>Lägg till kvitto</Text>
            <Text style={styles.quickPrimarySubtitle}>Fota nytt underlag</Text>
          </View>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.quickSecondary,
            pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] },
          ]}
          onPress={() => router.push("/(tabs)/receipts")}
        >
          <View style={styles.quickSecondaryIcon}>
            <Ionicons name="time-outline" size={22} color="#6B7280" />
          </View>
          <View>
            <Text style={styles.quickSecondaryTitle}>Mina kvitton</Text>
            <Text style={styles.quickSecondarySubtitle}>Se historik</Text>
          </View>
        </Pressable>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.reportCard,
          pressed && { opacity: 0.85 },
        ]}
        onPress={() => router.push("/(tabs)/reports")}
      >
        <View style={styles.reportLeft}>
          <View style={styles.reportIcon}>
            <Ionicons name="analytics-outline" size={22} color="#3B82F6" />
          </View>
          <View>
            <Text style={styles.reportTitle}>Rapporter & Export</Text>
            <Text style={styles.reportSubtitle}>Exportera till ekonomi</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#D1D5DB" />
      </Pressable>

      {recentReceipts.length > 0 && (
        <>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>Senaste aktivitet</Text>
            <Pressable onPress={() => router.push("/(tabs)/receipts")}>
              <Text style={styles.sectionAction}>Visa alla</Text>
            </Pressable>
          </View>
          <View style={styles.recentList}>
            {recentReceipts.map((r) => (
              <ReceiptRow key={r.id} receipt={r} />
            ))}
          </View>
        </>
      )}

      {receipts.length === 0 && (
        <View style={styles.emptyState}>
          <Ionicons name="receipt-outline" size={48} color="#D1D5DB" />
          <Text style={styles.emptyTitle}>Inga kvitton ännu</Text>
          <Text style={styles.emptyDesc}>
            Tryck på "Lägg till kvitto" för att komma igång
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  headerBrand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  brandIcon: {
    backgroundColor: Colors.light.primary,
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    color: Colors.light.text,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.light.textSecondary,
    marginLeft: 36,
  },
  avatarWrap: {
    position: "relative",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F0F0F0",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFF",
  },
  avatarDot: {
    position: "absolute",
    top: -1,
    right: -1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.light.primary,
    borderWidth: 2,
    borderColor: "#FFF",
  },
  alertCard: {
    marginHorizontal: 24,
    marginBottom: 24,
    backgroundColor: "#FEF2F2",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  alertIconWrap: {
    backgroundColor: "#FFF",
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: "#991B1B",
    marginBottom: 4,
  },
  alertDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: "#B91C1C",
    lineHeight: 17,
  },
  alertAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 10,
  },
  alertActionText: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    color: Colors.light.primary,
  },
  sectionLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    color: Colors.light.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 1,
    paddingHorizontal: 25,
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingRight: 24,
    marginBottom: 0,
  },
  sectionAction: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    color: Colors.light.primary,
  },
  quickGrid: {
    flexDirection: "row",
    paddingHorizontal: 24,
    gap: 14,
    marginBottom: 16,
  },
  quickPrimary: {
    flex: 1,
    backgroundColor: Colors.light.primary,
    borderRadius: 24,
    padding: 20,
    height: 150,
    justifyContent: "space-between",
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 6,
  },
  quickIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  quickPrimaryTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    color: "#FFF",
  },
  quickPrimarySubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: "rgba(255,255,255,0.8)",
    marginTop: 2,
  },
  quickSecondary: {
    flex: 1,
    backgroundColor: "#FFF",
    borderRadius: 24,
    padding: 20,
    height: 150,
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  quickSecondaryIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  quickSecondaryTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    color: Colors.light.text,
  },
  quickSecondarySubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  reportCard: {
    marginHorizontal: 24,
    marginBottom: 24,
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  reportLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  reportIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },
  reportTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.light.text,
  },
  reportSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
  recentList: {
    paddingHorizontal: 24,
    gap: 8,
  },
  receiptRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: "rgba(255,255,255,0.6)",
    borderRadius: 16,
    padding: 14,
  },
  receiptIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  receiptInfo: {
    flex: 1,
  },
  receiptTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  receiptStore: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: Colors.light.text,
    flex: 1,
    marginRight: 8,
  },
  receiptAmount: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.light.text,
  },
  receiptBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  receiptMeta: {
    fontFamily: "Inter_400Regular",
    fontSize: 10,
    color: Colors.light.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    fontFamily: "Inter_500Medium",
    fontSize: 10,
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 40,
    paddingHorizontal: 40,
    gap: 10,
  },
  emptyTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: Colors.light.text,
  },
  emptyDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.light.textSecondary,
    textAlign: "center",
    lineHeight: 19,
  },
});
