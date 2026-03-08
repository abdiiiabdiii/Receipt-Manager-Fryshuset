import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Pressable,
  TextInput,
  Platform,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useState, useMemo } from "react";
import { useReceipts, Receipt } from "@/lib/receipt-context";
import Colors from "@/constants/colors";
import * as Haptics from "expo-haptics";
const SORT_OPTIONS = ["Senaste", "Äldsta", "Högst belopp", "Lägst belopp"] as const;

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("sv-SE", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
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
    <View style={[styles.statusBadge, { backgroundColor: c.bg }]}>
      <Text style={[styles.statusText, { color: c.text }]}>{c.label}</Text>
    </View>
  );
}

function ReceiptCard({ receipt }: { receipt: Receipt }) {
  const { deleteReceipt, updateReceipt } = useReceipts();

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert("Kvittoalternativ", `${receipt.store || "Inköp"} - ${formatAmount(receipt.amount)}`, [
      {
        text: receipt.status === "pending" ? "Godkänn" : "Markera som väntande",
        onPress: () =>
          updateReceipt(receipt.id, {
            status: receipt.status === "pending" ? "approved" : "pending",
          }),
      },
      {
        text: "Arkivera",
        onPress: () => updateReceipt(receipt.id, { status: "archived" }),
      },
      {
        text: "Ta bort",
        style: "destructive",
        onPress: () => deleteReceipt(receipt.id),
      },
      { text: "Avbryt", style: "cancel" },
    ]);
  };

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
      onPress={() =>
        router.push({ pathname: "/receipt-detail", params: { id: receipt.id } })
      }
      onLongPress={handleLongPress}
    >
      <View style={styles.cardLeft}>
        {receipt.imageUri ? (
          <View style={styles.cardThumb}>
            <Ionicons name="image-outline" size={20} color="#9CA3AF" />
          </View>
        ) : (
          <View style={styles.cardThumb}>
            <Ionicons name="receipt-outline" size={20} color="#9CA3AF" />
          </View>
        )}
      </View>
      <View style={styles.cardContent}>
        <View style={styles.cardRow}>
          <Text style={styles.cardStore} numberOfLines={1}>
            {receipt.store || "Inköp"}
          </Text>
          <Text style={styles.cardAmount}>{formatAmount(receipt.amount)}</Text>
        </View>
        <View style={styles.cardRow}>
          <Text style={styles.cardMeta}>{receipt.verksamhet}</Text>
          <StatusBadge status={receipt.status} />
        </View>
        <View style={styles.cardRow}>
          <Text style={styles.cardDate}>{formatDate(receipt.date)}</Text>
          <Text style={styles.cardPerson}>{receipt.person}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function ReceiptsScreen() {
  const insets = useSafeAreaInsets();
  const { receipts, verksamheter } = useReceipts();
  const FILTER_OPTIONS = ["Alla", ...verksamheter];
  const [search, setSearch] = useState("");
  const [filterIdx, setFilterIdx] = useState(0);
  const [sortIdx, setSortIdx] = useState(0);
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const filteredReceipts = useMemo(() => {
    let filtered = [...receipts];

    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.store.toLowerCase().includes(q) ||
          r.verksamhet.toLowerCase().includes(q) ||
          r.person.toLowerCase().includes(q) ||
          r.comment.toLowerCase().includes(q)
      );
    }

    if (filterIdx > 0) {
      const v = FILTER_OPTIONS[filterIdx];
      filtered = filtered.filter((r) => r.verksamhet === v);
    }

    const sortKey = SORT_OPTIONS[sortIdx];
    switch (sortKey) {
      case "Senaste":
        filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        break;
      case "Äldsta":
        filtered.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        break;
      case "Högst belopp":
        filtered.sort((a, b) => b.amount - a.amount);
        break;
      case "Lägst belopp":
        filtered.sort((a, b) => a.amount - b.amount);
        break;
    }

    return filtered;
  }, [receipts, search, filterIdx, sortIdx]);

  const totalAmount = useMemo(
    () => filteredReceipts.reduce((sum, r) => sum + r.amount, 0),
    [filteredReceipts]
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Mina kvitton</Text>
        <Pressable
          style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.8 }]}
          onPress={() => router.push("/add-receipt")}
        >
          <Ionicons name="add" size={22} color="#FFF" />
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color="#9CA3AF" />
        <TextInput
          style={styles.searchInput}
          placeholder="Sök kvitton..."
          placeholderTextColor="#9CA3AF"
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <Pressable onPress={() => setSearch("")}>
            <Ionicons name="close-circle" size={18} color="#9CA3AF" />
          </Pressable>
        )}
      </View>

      <View style={styles.filtersRow}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={FILTER_OPTIONS}
          keyExtractor={(item) => item}
          contentContainerStyle={{ paddingHorizontal: 24, gap: 8 }}
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => {
                setFilterIdx(index);
                Haptics.selectionAsync();
              }}
              style={[
                styles.filterChip,
                index === filterIdx && styles.filterChipActive,
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  index === filterIdx && styles.filterChipTextActive,
                ]}
              >
                {item}
              </Text>
            </Pressable>
          )}
        />
      </View>

      <View style={styles.sortRow}>
        <Text style={styles.resultCount}>
          {filteredReceipts.length} kvitto{filteredReceipts.length !== 1 ? "n" : ""}{" "}
          <Text style={styles.totalAmount}>({formatAmount(totalAmount)})</Text>
        </Text>
        <Pressable
          style={styles.sortBtn}
          onPress={() => {
            setSortIdx((prev) => (prev + 1) % SORT_OPTIONS.length);
            Haptics.selectionAsync();
          }}
        >
          <Ionicons name="swap-vertical" size={14} color={Colors.light.primary} />
          <Text style={styles.sortText}>{SORT_OPTIONS[sortIdx]}</Text>
        </Pressable>
      </View>

      <FlatList
        data={filteredReceipts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 120, gap: 10 }}
        scrollEnabled={filteredReceipts.length > 0}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <ReceiptCard receipt={item} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="search" size={40} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>Inga kvitton hittades</Text>
            <Text style={styles.emptyDesc}>
              Försök ändra sökning eller filter
            </Text>
          </View>
        }
      />
    </View>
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
    paddingTop: 12,
    paddingBottom: 12,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    color: Colors.light.text,
    letterSpacing: -0.5,
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.light.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    marginHorizontal: 24,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.light.text,
    padding: 0,
  },
  filtersRow: {
    marginBottom: 12,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  filterChipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  filterChipText: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  filterChipTextActive: {
    color: "#FFF",
  },
  sortRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  resultCount: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    color: Colors.light.textSecondary,
  },
  totalAmount: {
    fontFamily: "Inter_600SemiBold",
    color: Colors.light.text,
  },
  sortBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  sortText: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: Colors.light.primary,
  },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 14,
    flexDirection: "row",
    gap: 12,
    borderWidth: 1,
    borderColor: "#F0F0F0",
  },
  cardLeft: {},
  cardThumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
    justifyContent: "center",
  },
  cardContent: {
    flex: 1,
    gap: 6,
  },
  cardRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardStore: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.light.text,
    flex: 1,
    marginRight: 8,
  },
  cardAmount: {
    fontFamily: "Inter_700Bold",
    fontSize: 14,
    color: Colors.light.text,
  },
  cardMeta: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: Colors.light.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  cardDate: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: Colors.light.textSecondary,
  },
  cardPerson: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: Colors.light.textSecondary,
  },
  statusBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusText: {
    fontFamily: "Inter_500Medium",
    fontSize: 10,
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 60,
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
  },
});
