import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Pressable,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, router } from "expo-router";
import { Image } from "expo-image";
import { useReceipts, Receipt } from "@/lib/receipt-context";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("sv-SE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });
}

function formatAmount(amount: number) {
  return amount.toFixed(2).replace(".", ",") + " kr";
}

function StatusBadge({ status }: { status: Receipt["status"] }) {
  const config = {
    pending: {
      bg: "#FEF3C7",
      text: "#D97706",
      label: "Väntar",
      icon: "time-outline" as const,
    },
    approved: {
      bg: "#DCFCE7",
      text: "#16A34A",
      label: "Godkänd",
      icon: "checkmark-circle-outline" as const,
    },
    archived: {
      bg: "#E5E7EB",
      text: "#6B7280",
      label: "Arkiverad",
      icon: "archive-outline" as const,
    },
  };
  const c = config[status];
  return (
    <View style={[styles.statusBadge, { backgroundColor: c.bg }]}>
      <Ionicons name={c.icon} size={14} color={c.text} />
      <Text style={[styles.statusText, { color: c.text }]}>{c.label}</Text>
    </View>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <Ionicons name={icon} size={18} color="#9CA3AF" />
      </View>
      <View style={styles.detailContent}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

export default function ReceiptDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { receipts, updateReceipt, deleteReceipt } = useReceipts();
  const receipt = receipts.find((r) => r.id === id);

  if (!receipt) {
    return (
      <View style={styles.notFound}>
        <Ionicons name="alert-circle-outline" size={48} color="#D1D5DB" />
        <Text style={styles.notFoundText}>Kvittot hittades inte</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.notFoundLink}>Gå tillbaka</Text>
        </Pressable>
      </View>
    );
  }

  const handleStatusChange = (newStatus: Receipt["status"]) => {
    updateReceipt(receipt.id, { status: newStatus });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleDelete = () => {
    Alert.alert("Ta bort kvitto", "Är du säker på att du vill ta bort detta kvitto?", [
      { text: "Avbryt", style: "cancel" },
      {
        text: "Ta bort",
        style: "destructive",
        onPress: async () => {
          await deleteReceipt(receipt.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          router.back();
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      {receipt.imageUri ? (
        <View style={styles.imageWrap}>
          <Image
            source={{ uri: receipt.imageUri }}
            style={styles.image}
            contentFit="cover"
          />
        </View>
      ) : (
        <View style={styles.noImageWrap}>
          <View style={styles.noImageBox}>
            <Ionicons name="receipt-outline" size={40} color="#D1D5DB" />
            <Text style={styles.noImageText}>Ingen bild bifogad</Text>
          </View>
        </View>
      )}

      <View style={styles.content}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.store}>{receipt.store || "Inköp"}</Text>
            <Text style={styles.date}>
              {formatDate(receipt.date)} kl. {formatTime(receipt.date)}
            </Text>
          </View>
          <StatusBadge status={receipt.status} />
        </View>

        <View style={styles.amountCard}>
          <View style={styles.amountTop}>
            <Text style={styles.amountLabel}>Belopp</Text>
            <View style={styles.amountBadge}>
              <Text style={styles.amountBadgeText}>{receipt.verksamhet}</Text>
            </View>
          </View>
          <Text style={styles.amountValue}>{formatAmount(receipt.amount)}</Text>
        </View>

        <View style={styles.detailsCard}>
          <DetailRow
            icon="business-outline"
            label="Verksamhet"
            value={receipt.verksamhet}
          />
          <View style={styles.detailDivider} />
          <DetailRow
            icon="person-outline"
            label="Person"
            value={receipt.person}
          />
          {receipt.comment ? (
            <>
              <View style={styles.detailDivider} />
              <DetailRow
                icon="chatbubble-outline"
                label="Kommentar"
                value={receipt.comment}
              />
            </>
          ) : null}
        </View>

        <View style={styles.actionSection}>
          <Text style={styles.actionTitle}>Ändra status</Text>
          <View style={styles.actionRow}>
            {receipt.status !== "approved" && (
              <Pressable
                style={({ pressed }) => [
                  styles.actionBtn,
                  { backgroundColor: "#F0FDF4", borderColor: "#BBF7D0" },
                  pressed && { opacity: 0.8 },
                ]}
                onPress={() => handleStatusChange("approved")}
              >
                <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
                <Text style={[styles.actionBtnText, { color: "#16A34A" }]}>
                  Godkänn
                </Text>
              </Pressable>
            )}
            {receipt.status !== "archived" && (
              <Pressable
                style={({ pressed }) => [
                  styles.actionBtn,
                  { backgroundColor: "#F3F4F6", borderColor: "#E5E7EB" },
                  pressed && { opacity: 0.8 },
                ]}
                onPress={() => handleStatusChange("archived")}
              >
                <Ionicons name="archive" size={18} color="#6B7280" />
                <Text style={[styles.actionBtnText, { color: "#6B7280" }]}>
                  Arkivera
                </Text>
              </Pressable>
            )}
            {receipt.status !== "pending" && (
              <Pressable
                style={({ pressed }) => [
                  styles.actionBtn,
                  { backgroundColor: "#FFFBEB", borderColor: "#FDE68A" },
                  pressed && { opacity: 0.8 },
                ]}
                onPress={() => handleStatusChange("pending")}
              >
                <Ionicons name="time" size={18} color="#D97706" />
                <Text style={[styles.actionBtnText, { color: "#D97706" }]}>
                  Väntande
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.deleteBtn,
            pressed && { opacity: 0.8 },
          ]}
          onPress={handleDelete}
        >
          <Ionicons name="trash-outline" size={18} color={Colors.light.error} />
          <Text style={styles.deleteBtnText}>Ta bort kvitto</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  imageWrap: {
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  image: {
    width: "100%",
    height: 220,
    borderRadius: 16,
  },
  noImageWrap: {
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  noImageBox: {
    height: 140,
    backgroundColor: "#FFF",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  noImageText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  store: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: Colors.light.text,
    letterSpacing: -0.3,
  },
  date: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.light.textSecondary,
    marginTop: 4,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
  },
  amountCard: {
    backgroundColor: Colors.light.primary,
    borderRadius: 20,
    padding: 24,
    marginBottom: 16,
  },
  amountTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  amountLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: "rgba(255,255,255,0.85)",
  },
  amountBadge: {
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  amountBadgeText: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    color: "rgba(255,255,255,0.9)",
  },
  amountValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 34,
    color: "#FFFFFF",
    letterSpacing: -1,
  },
  detailsCard: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#F0F0F0",
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    paddingVertical: 4,
  },
  detailIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: Colors.light.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  detailValue: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: Colors.light.text,
  },
  detailDivider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginVertical: 10,
  },
  actionSection: {
    marginBottom: 20,
  },
  actionTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.light.text,
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
  },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FECACA",
    backgroundColor: "#FEF2F2",
  },
  deleteBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.light.error,
  },
  notFound: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: Colors.light.background,
  },
  notFoundText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
    color: Colors.light.text,
  },
  notFoundLink: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.light.primary,
  },
});
