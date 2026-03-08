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

const VERKSAMHET_COLORS: Record<string, string> = {
  "Fredagsboll": "#22C55E",
  "FoodFactory": "#F59E0B",
  "DIY": "#8B5CF6",
  "Dans": "#EC4899",
  "Gym": "#3B82F6",
  "Bulle & Snack": "#F97316",
};

function formatDate(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days === 0) return "Idag";
  if (days === 1) return "Igår";
  if (days < 7) return `${days} dagar sedan`;
  return d.toLocaleDateString("sv-SE", { day: "numeric", month: "short" });
}

function formatAmount(amount: number) {
  return amount.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " kr";
}

function StatusDot({ status }: { status: Receipt["status"] }) {
  const color = status === "approved" ? Colors.light.success : status === "pending" ? "#F59E0B" : "#9CA3AF";
  return <View style={[styles.statusDot, { backgroundColor: color }]} />;
}

function ReceiptCard({ receipt }: { receipt: Receipt }) {
  const { deleteReceipt, updateReceipt } = useReceipts();
  const accentColor = VERKSAMHET_COLORS[receipt.verksamhet] || Colors.light.primary;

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
      style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.98 }] }]}
      onPress={() => router.push({ pathname: "/receipt-detail", params: { id: receipt.id } })}
      onLongPress={handleLongPress}
    >
      <View style={[styles.cardAccent, { backgroundColor: accentColor }]} />
      <View style={styles.cardBody}>
        <View style={styles.cardTopRow}>
          <View style={styles.cardTitleRow}>
            <StatusDot status={receipt.status} />
            <Text style={styles.cardStore} numberOfLines={1}>{receipt.store || "Inköp"}</Text>
          </View>
          <Text style={styles.cardAmount}>{formatAmount(receipt.amount)}</Text>
        </View>
        <View style={styles.cardBottomRow}>
          <Text style={styles.cardMeta}>{receipt.verksamhet}</Text>
          <Text style={styles.cardDivider}>·</Text>
          <Text style={styles.cardMeta}>{receipt.person}</Text>
          <View style={{ flex: 1 }} />
          <Text style={styles.cardDate}>{formatDate(receipt.date)}</Text>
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
  const [showSearch, setShowSearch] = useState(false);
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
        <Text style={styles.title}>Kvitton</Text>
        <View style={styles.headerActions}>
          <Pressable
            style={styles.headerBtn}
            onPress={() => {
              setShowSearch(!showSearch);
              if (showSearch) setSearch("");
            }}
          >
            <Ionicons name={showSearch ? "close" : "search"} size={20} color={Colors.light.text} />
          </Pressable>
          <Pressable
            style={styles.addBtn}
            onPress={() => router.push("/add-receipt")}
          >
            <Ionicons name="add" size={20} color="#FFF" />
          </Pressable>
        </View>
      </View>

      {showSearch && (
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={16} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="Sök butik, person, verksamhet..."
            placeholderTextColor="#9CA3AF"
            value={search}
            onChangeText={setSearch}
            autoFocus
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={16} color="#9CA3AF" />
            </Pressable>
          )}
        </View>
      )}

      <View style={styles.filtersRow}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={FILTER_OPTIONS}
          keyExtractor={(item) => item}
          contentContainerStyle={{ paddingHorizontal: 24, gap: 6 }}
          scrollEnabled={FILTER_OPTIONS.length > 0}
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
          {filteredReceipts.length} kvitto{filteredReceipts.length !== 1 ? "n" : ""}
          <Text style={styles.totalAmount}> · {formatAmount(totalAmount)}</Text>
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
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 120, gap: 8 }}
        scrollEnabled={filteredReceipts.length > 0}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <ReceiptCard receipt={item} />}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={36} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>
              {search || filterIdx > 0 ? "Inga kvitton hittades" : "Inga kvitton ännu"}
            </Text>
            <Text style={styles.emptyDesc}>
              {search || filterIdx > 0 ? "Försök ändra sökning eller filter" : "Tryck + för att registrera ditt första kvitto"}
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
    paddingBottom: 14,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    color: Colors.light.text,
    letterSpacing: -0.5,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#EBEBEB",
    alignItems: "center",
    justifyContent: "center",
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
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.light.text,
    padding: 0,
  },
  filtersRow: {
    marginBottom: 10,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "#FFF",
  },
  filterChipActive: {
    backgroundColor: Colors.light.text,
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
    marginBottom: 10,
  },
  resultCount: {
    fontFamily: "Inter_400Regular",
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
    borderRadius: 14,
    flexDirection: "row",
    overflow: "hidden",
  },
  cardAccent: {
    width: 4,
  },
  cardBody: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 6,
  },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
    marginRight: 10,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  cardStore: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: Colors.light.text,
    flex: 1,
  },
  cardAmount: {
    fontFamily: "Inter_700Bold",
    fontSize: 15,
    color: Colors.light.text,
  },
  cardBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  cardMeta: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  cardDivider: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: "#D1D5DB",
  },
  cardDate: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 80,
    gap: 8,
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
